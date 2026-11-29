use axum::{
    extract::{Extension, Request, State},
    response::Response,
};
use futures_util::{SinkExt, StreamExt};
use hyper::upgrade::OnUpgrade;
use serde::Serialize;
use std::{
    fs,
    fs::{File, OpenOptions},
    io::{self, Read, Write},
    os::{
        fd::{AsRawFd, RawFd},
        unix::fs::{FileTypeExt, OpenOptionsExt},
    },
    path::Path,
    process::{Command, Stdio},
    sync::{LazyLock, Mutex, Once, OnceLock},
    thread,
    time::{Duration, Instant},
};
use time::{OffsetDateTime, format_description::well_known::Rfc3339};
use tokio::sync::{broadcast, mpsc};
use tokio_tungstenite::{
    WebSocketStream,
    tungstenite::{Message, protocol::WebSocketConfig},
};

use crate::{
    AppError, Result,
    http::{
        middleware::{CurrentSession, TransportSession},
        proxy::ClientInfo,
    },
    state::AppState,
    ws::{
        input::{self, Socket},
        origin::validate_ws_origin,
    },
};

type InputSink = futures_util::stream::SplitSink<WebSocketStream<Box<dyn Socket>>, Message>;

const HID_KEYBOARD: &str = "/dev/hidg0";
const HID_MOUSE_RELATIVE: &str = "/dev/hidg1";
const HID_MOUSE_ABSOLUTE: &str = "/dev/hidg2";
const HID_WRITE_TIMEOUT: Duration = Duration::from_millis(50);
const HID_WRITE_RETRY_DELAY: Duration = Duration::from_millis(1);
const HID_REOPEN_TIMEOUT: Duration = Duration::from_secs(2);
const HID_REOPEN_RETRY_DELAY: Duration = Duration::from_millis(100);
const HID_RECOVERY_TIMEOUT: Duration = Duration::from_secs(5);
/// At most one USB gadget reset per this interval: each reset also drops virtual media and the
/// USB network, and it cannot help while the host is off.
const HID_RECOVERY_COOLDOWN: Duration = Duration::from_secs(60);
const HID_RECOVERY_RETRY_DELAY: Duration = Duration::from_millis(100);
const HID_EVENT_QUEUE_CAPACITY: usize = 200;
const MAX_WS_MESSAGE_BYTES: usize = 16;
const MOUSE_JIGGLER_CONFIG: &str = "/etc/kvm/mouse-jiggler";
const MOUSE_JIGGLER_INTERVAL: Duration = Duration::from_secs(15);
const USB_DEV_SCRIPT: &str = "/etc/init.d/S03usbdev";
const USB_UDC_CLASS: &str = "/sys/class/udc";

const KEYBOARD_LED_STATUS_EVENT: &str = "hid-led-status";
const LED_REOPEN_INTERVAL: Duration = Duration::from_secs(2);
const LED_RETRY_PAUSE: Duration = Duration::from_millis(250);

const HEARTBEAT_EVENT: u8 = 0;
const KEYBOARD_EVENT: u8 = 1;
const MOUSE_EVENT: u8 = 2;
const JIGGLER_MODE_RELATIVE: &str = "relative";
const JIGGLER_MODE_ABSOLUTE: &str = "absolute";

static HID: LazyLock<HidDevices> = LazyLock::new(HidDevices::default);
static MOUSE_JIGGLER: LazyLock<Mutex<MouseJiggler>> =
    LazyLock::new(|| Mutex::new(MouseJiggler::from_config()));
static KEYBOARD_LEDS: LazyLock<Mutex<KeyboardLedStatus>> =
    LazyLock::new(|| Mutex::new(KeyboardLedStatus::default()));
static LED_READER_START: Once = Once::new();
static LED_READER_NOTIFY: OnceLock<[RawFd; 2]> = OnceLock::new();
static WS_EVENTS: LazyLock<broadcast::Sender<String>> = LazyLock::new(|| {
    let (tx, _) = broadcast::channel(64);
    tx
});

#[derive(Serialize)]
struct WsEnvelope<'a> {
    #[serde(rename = "type")]
    kind: &'a str,
    data: &'a str,
}

/// Lock-key LED state last reported by the remote host through the keyboard
/// HID output report. `known` is false until the host has sent one.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct KeyboardLedStatus {
    #[serde(rename = "numLock")]
    pub num_lock: bool,
    #[serde(rename = "capsLock")]
    pub caps_lock: bool,
    #[serde(rename = "scrollLock")]
    pub scroll_lock: bool,
    pub known: bool,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Default)]
struct HidDevices {
    keyboard: Mutex<Option<File>>,
    relative_mouse: Mutex<Option<File>>,
    absolute_mouse: Mutex<Option<File>>,
    /// When the last gadget reset was attempted.
    recovery: Mutex<Option<Instant>>,
}

#[derive(Debug)]
struct MouseJiggler {
    enabled: bool,
    running: bool,
    mode: String,
    last_updated: Instant,
}

impl MouseJiggler {
    fn from_config() -> Self {
        Self::from_config_at(Path::new(MOUSE_JIGGLER_CONFIG))
    }

    fn from_config_at(path: &Path) -> Self {
        let mode = fs::read_to_string(path)
            .ok()
            .map(|value| normalize_jiggler_mode(value.trim()))
            .unwrap_or_else(|| JIGGLER_MODE_RELATIVE.to_string());
        Self {
            enabled: path.exists(),
            running: false,
            mode,
            last_updated: Instant::now(),
        }
    }

    /// Mark a loop as running when the jiggler is enabled and none runs yet. True means the
    /// caller must start that loop.
    fn claim_loop(&mut self) -> bool {
        if !self.enabled || self.running {
            return false;
        }
        self.running = true;
        self.last_updated = Instant::now();
        true
    }
}

impl HidDevices {
    fn write_keyboard(&self, report: &[u8]) -> io::Result<()> {
        self.write_device(&self.keyboard, HID_KEYBOARD, report)
    }

    fn write_relative_mouse(&self, report: &[u8]) -> io::Result<()> {
        self.write_device(&self.relative_mouse, HID_MOUSE_RELATIVE, report)
    }

    fn write_absolute_mouse(&self, report: &[u8]) -> io::Result<()> {
        self.write_device(&self.absolute_mouse, HID_MOUSE_ABSOLUTE, report)
    }

    // One attempt with the short write timeout: no waiting for the device to come back and no
    // USB recovery. For callers that would rather know at once that the host is not reading.
    fn write_absolute_mouse_once(&self, report: &[u8]) -> io::Result<()> {
        let mut guard = self
            .absolute_mouse
            .lock()
            .map_err(|_| io::Error::other("hid device lock poisoned"))?;
        if guard.is_none() {
            *guard = Some(open_hid(HID_MOUSE_ABSOLUTE)?);
        }
        let result = write_with_timeout(guard.as_mut().expect("hid file is open"), report);
        if result.is_err() {
            *guard = None;
        }
        result
    }

    fn write_device(
        &self,
        slot: &Mutex<Option<File>>,
        path: &'static str,
        report: &[u8],
    ) -> io::Result<()> {
        let mut deadline = Instant::now() + HID_REOPEN_TIMEOUT;
        let mut recovered = false;

        loop {
            let result = {
                let mut guard = slot
                    .lock()
                    .map_err(|_| io::Error::other("hid device lock poisoned"))?;

                let open_result = if guard.is_none() {
                    open_hid(path).map(|file| {
                        *guard = Some(file);
                        if path == HID_KEYBOARD {
                            notify_led_reader();
                        }
                    })
                } else {
                    Ok(())
                };

                match open_result {
                    Ok(()) => {
                        let result =
                            write_with_timeout(guard.as_mut().expect("hid file is open"), report);
                        if result.is_err() {
                            *guard = None;
                        }
                        result
                    }
                    Err(err) => Err(err),
                }
            };

            match result {
                Ok(()) => return Ok(()),
                Err(err) => {
                    if !is_reopen_retryable_hid_error(&err) || Instant::now() >= deadline {
                        if !recovered && should_try_hid_recovery(&err) {
                            match self.recover_usb_device(path) {
                                Ok(()) => {
                                    recovered = true;
                                    deadline = Instant::now() + HID_REOPEN_TIMEOUT;
                                    continue;
                                }
                                // A skipped reset (host off or asleep, or one just done) is expected;
                                // do not flood the log.
                                Err(recovery_err)
                                    if recovery_err.kind() == io::ErrorKind::WouldBlock =>
                                {
                                    tracing::debug!(
                                        path,
                                        error = %err,
                                        reason = %recovery_err,
                                        "HID recovery skipped after write failure"
                                    );
                                }
                                Err(recovery_err) => {
                                    tracing::warn!(
                                        path,
                                        error = %err,
                                        recovery_error = %recovery_err,
                                        "failed to recover HID device after write failure"
                                    );
                                }
                            }
                        }
                        return Err(hid_unavailable_error(path, err));
                    }

                    let delay = deadline
                        .saturating_duration_since(Instant::now())
                        .min(HID_REOPEN_RETRY_DELAY);
                    if delay.is_zero() {
                        return Err(hid_unavailable_error(path, err));
                    }
                    thread::sleep(delay);
                }
            }
        }
    }

    fn close_all(&self) -> io::Result<()> {
        notify_led_reader();
        close_hid_slot(&self.keyboard)?;
        close_hid_slot(&self.relative_mouse)?;
        close_hid_slot(&self.absolute_mouse)
    }

    fn recover_usb_device(&self, path: &str) -> io::Result<()> {
        let mut last_reset = self
            .recovery
            .lock()
            .map_err(|_| io::Error::other("hid recovery lock poisoned"))?;

        let state = read_usb_udc_state().unwrap_or(None);
        match gadget_reset_decision(state.as_deref(), *last_reset, Instant::now()) {
            ResetDecision::NotNeeded => return Ok(()),
            ResetDecision::Skip(reason) => {
                return Err(io::Error::new(io::ErrorKind::WouldBlock, reason));
            }
            ResetDecision::Reset => {}
        }

        tracing::warn!(
            path,
            state = state.as_deref().unwrap_or("unknown"),
            "HID write failed while USB gadget is not configured; resetting USB gadget"
        );
        *last_reset = Some(Instant::now());
        self.close_all()?;
        run_usb_dev_restart()?;
        wait_for_usb_udc_configured(HID_RECOVERY_TIMEOUT)
    }
}

pub fn write_keyboard_report(report: &[u8]) -> io::Result<()> {
    HID.write_keyboard(report)
}

pub fn write_relative_mouse_report(report: &[u8]) -> io::Result<()> {
    HID.write_relative_mouse(report)
}

pub fn write_absolute_mouse_report(report: &[u8]) -> io::Result<()> {
    HID.write_absolute_mouse(report)
}

/// Like `write_absolute_mouse_report`, but a single attempt: it fails after the short write
/// timeout instead of retrying for seconds when the host is not reading the mouse.
pub fn write_absolute_mouse_report_once(report: &[u8]) -> io::Result<()> {
    HID.write_absolute_mouse_once(report)
}

pub fn close_cached_hid_devices() -> io::Result<()> {
    HID.close_all()
}

/// Starts the thread that reads the keyboard LED output reports. Idempotent.
pub fn start_keyboard_led_reader() {
    LED_READER_START.call_once(|| {
        let Some(fds) = create_notify_pipe() else {
            tracing::warn!("failed to create the keyboard LED reader notifier");
            return;
        };
        let _ = LED_READER_NOTIFY.set(fds);
        if let Err(err) = thread::Builder::new()
            .name("hid-led-reader".to_string())
            .spawn(move || keyboard_led_reader_loop(fds[0]))
        {
            tracing::warn!(error = %err, "failed to start the keyboard LED reader");
        }
    });
}

/// Snapshot of the remote keyboard lock LEDs.
pub fn keyboard_led_status() -> KeyboardLedStatus {
    KEYBOARD_LEDS
        .lock()
        .map(|status| status.clone())
        .unwrap_or_default()
}

fn led_status_from_report(report: u8) -> KeyboardLedStatus {
    KeyboardLedStatus {
        num_lock: report & 0x01 != 0,
        caps_lock: report & 0x02 != 0,
        scroll_lock: report & 0x04 != 0,
        known: true,
        updated_at: OffsetDateTime::now_utc()
            .format(&Rfc3339)
            .unwrap_or_default(),
    }
}

fn same_led_state(a: &KeyboardLedStatus, b: &KeyboardLedStatus) -> bool {
    a.num_lock == b.num_lock
        && a.caps_lock == b.caps_lock
        && a.scroll_lock == b.scroll_lock
        && a.known == b.known
}

/// Stores the state of an output report and returns it when it changed.
fn apply_led_report(store: &Mutex<KeyboardLedStatus>, report: u8) -> Option<KeyboardLedStatus> {
    let next = led_status_from_report(report);
    let mut current = store.lock().ok()?;
    let changed = !same_led_state(&current, &next);
    *current = next.clone();
    changed.then_some(next)
}

fn update_keyboard_led_status(report: u8) {
    if let Some(next) = apply_led_report(&KEYBOARD_LEDS, report)
        && let Ok(data) = serde_json::to_string(&next)
    {
        broadcast_event(KEYBOARD_LED_STATUS_EVENT, &data);
    }
}

fn create_notify_pipe() -> Option<[RawFd; 2]> {
    let mut fds = [0 as RawFd; 2];
    // SAFETY: `fds` is a valid out-array of two descriptors.
    if unsafe { nix::libc::pipe(fds.as_mut_ptr()) } != 0 {
        return None;
    }
    for fd in fds {
        // SAFETY: both descriptors were just created and are owned here.
        let configured = unsafe {
            nix::libc::fcntl(fd, nix::libc::F_SETFD, nix::libc::FD_CLOEXEC) == 0
                && nix::libc::fcntl(fd, nix::libc::F_SETFL, nix::libc::O_NONBLOCK) == 0
        };
        if !configured {
            // SAFETY: closing the descriptors created above.
            unsafe {
                nix::libc::close(fds[0]);
                nix::libc::close(fds[1]);
            }
            return None;
        }
    }
    Some(fds)
}

/// Wakes the reader so it reopens the keyboard device.
fn notify_led_reader() {
    if let Some(fds) = LED_READER_NOTIFY.get() {
        let byte = 1_u8;
        // SAFETY: writes one byte from a valid buffer to our own nonblocking pipe;
        // a full pipe (EAGAIN) already means a wake-up is pending.
        unsafe {
            nix::libc::write(fds[1], (&byte as *const u8).cast(), 1);
        }
    }
}

fn drain_led_notifier(fd: RawFd) {
    let mut buffer = [0_u8; 64];
    // SAFETY: reads into a valid buffer from our own nonblocking pipe.
    while unsafe { nix::libc::read(fd, buffer.as_mut_ptr().cast(), buffer.len()) } > 0 {}
}

enum LedWait {
    Report,
    Notified,
    Failed,
}

/// Waits for an output report on `device` (when given) or a wake-up on `notify`.
fn wait_for_led_event(device: Option<RawFd>, notify: RawFd, timeout_ms: i32) -> LedWait {
    let mut fds = [
        nix::libc::pollfd {
            fd: notify,
            events: nix::libc::POLLIN,
            revents: 0,
        },
        nix::libc::pollfd {
            fd: device.unwrap_or(-1),
            events: nix::libc::POLLIN,
            revents: 0,
        },
    ];
    // SAFETY: `fds` is a valid array of two pollfd structures.
    let result =
        unsafe { nix::libc::poll(fds.as_mut_ptr(), fds.len() as nix::libc::nfds_t, timeout_ms) };
    if result < 0 {
        return LedWait::Failed;
    }
    if fds[0].revents & nix::libc::POLLIN != 0 {
        drain_led_notifier(notify);
        return LedWait::Notified;
    }
    let device_events =
        nix::libc::POLLIN | nix::libc::POLLERR | nix::libc::POLLHUP | nix::libc::POLLNVAL;
    if device.is_some() && fds[1].revents & device_events != 0 {
        return LedWait::Report;
    }
    LedWait::Failed
}

fn keyboard_led_reader_loop(notify: RawFd) {
    let mut buffer = [0_u8; 64];
    loop {
        // Read-only and blocking: the loop waits with poll, so an idle host costs nothing.
        let Ok(mut file) = OpenOptions::new().read(true).open(HID_KEYBOARD) else {
            wait_for_led_event(None, notify, LED_REOPEN_INTERVAL.as_millis() as i32);
            continue;
        };

        loop {
            match wait_for_led_event(Some(file.as_raw_fd()), notify, -1) {
                LedWait::Notified => break,
                LedWait::Report => match file.read(&mut buffer) {
                    // The keyboard descriptor declares boot-keyboard reports without a
                    // report ID, so the LED output report is one byte: bits 0-4 are
                    // the LED bitmap.
                    Ok(read) if read > 0 => update_keyboard_led_status(buffer[0]),
                    _ => {
                        thread::sleep(LED_RETRY_PAUSE);
                        break;
                    }
                },
                LedWait::Failed => {
                    thread::sleep(LED_RETRY_PAUSE);
                    break;
                }
            }
        }
    }
}

pub fn broadcast_event(kind: &str, data: &str) {
    if let Some(message) = ws_event_message(kind, data) {
        let _ = WS_EVENTS.send(message);
    }
}

pub async fn connect(
    State(state): State<AppState>,
    client: ClientInfo,
    current: Option<Extension<CurrentSession>>,
    mut request: Request,
) -> Result<Response> {
    // With authentication off there is no session and so no role to restrict.
    let can_control = current
        .as_ref()
        .is_none_or(|Extension(CurrentSession(session))| session.role.can_control());
    let session = TransportSession::capture(&state.config, current)?;
    if !validate_ws_origin(request.headers(), &state.config, &client) {
        return Err(AppError::Forbidden("invalid websocket origin".to_string()));
    }
    let not_websocket = || AppError::BadRequest("not a websocket upgrade".to_string());
    let response = input::accept_upgrade(request.headers()).ok_or_else(not_websocket)?;
    let upgrade = request
        .extensions_mut()
        .remove::<OnUpgrade>()
        .ok_or_else(not_websocket)?;

    let config = WebSocketConfig::default()
        .max_message_size(Some(MAX_WS_MESSAGE_BYTES))
        .max_frame_size(Some(MAX_WS_MESSAGE_BYTES));
    input::on_upgrade(upgrade, config, move |socket| {
        handle_socket(socket, session, can_control)
    });
    Ok(response)
}

async fn handle_socket(
    socket: WebSocketStream<Box<dyn Socket>>,
    session: TransportSession,
    can_control: bool,
) {
    // The socket lives as long as the login that opened it: logout, a password change or expiry
    // end it, and the keys and buttons it held are released.
    if !session.is_active() {
        return;
    }
    let (mut ws_tx, mut ws_rx) = socket.split();
    let (keyboard_tx, keyboard_rx) = mpsc::channel(HID_EVENT_QUEUE_CAPACITY);
    let (mouse_tx, mouse_rx) = mpsc::channel(HID_EVENT_QUEUE_CAPACITY);
    let keyboard_worker = tokio::spawn(keyboard_worker(keyboard_rx, session.clone()));
    let mouse_worker = tokio::spawn(mouse_worker(mouse_rx, session.clone()));
    send_capture_status_snapshot(&mut ws_tx).await;
    send_keyboard_led_snapshot(&mut ws_tx).await;

    let mut event_rx = WS_EVENTS.subscribe();
    let event_writer = tokio::spawn(async move {
        loop {
            match event_rx.recv().await {
                Ok(message) => {
                    if ws_tx.send(Message::Text(message.into())).await.is_err() {
                        break;
                    }
                }
                Err(broadcast::error::RecvError::Lagged(_)) => continue,
                Err(broadcast::error::RecvError::Closed) => break,
            }
        }
    });

    loop {
        let message = tokio::select! {
            biased;
            _ = session.ended() => break,
            message = ws_rx.next() => match message {
                Some(message) => message,
                None => break,
            },
        };
        let Ok(message) = message else {
            break;
        };

        let data = match message {
            Message::Binary(data) => data,
            Message::Text(text) => text.as_bytes().to_vec().into(),
            Message::Close(_) => break,
            Message::Ping(_) | Message::Pong(_) | Message::Frame(_) => continue,
        };

        if data.is_empty() || data.len() > MAX_WS_MESSAGE_BYTES {
            continue;
        }

        match data[0] {
            HEARTBEAT_EVENT => {}
            // A viewer watches; its input never reaches the target.
            KEYBOARD_EVENT | MOUSE_EVENT if !can_control => {}
            KEYBOARD_EVENT => {
                if data.len() != 9 {
                    continue;
                }
                touch_mouse_jiggler();
                let report = data[1..].to_vec();
                if !enqueue_report(&keyboard_tx, report, &session).await {
                    break;
                }
            }
            MOUSE_EVENT => match data.len() - 1 {
                4 => {
                    touch_mouse_jiggler();
                    let report = data[1..].to_vec();
                    if !enqueue_report(&mouse_tx, report, &session).await {
                        break;
                    }
                }
                6 => {
                    touch_mouse_jiggler();
                    let report = data[1..].to_vec();
                    if !enqueue_report(&mouse_tx, report, &session).await {
                        break;
                    }
                }
                _ => {}
            },
            _ => {}
        }
    }

    drop(keyboard_tx);
    drop(mouse_tx);
    event_writer.abort();
    let _ = keyboard_worker.await;
    let _ = mouse_worker.await;
}

async fn send_capture_status_snapshot(ws_tx: &mut InputSink) {
    for status in crate::api::stream::capture_status_snapshot() {
        let Ok(data) = serde_json::to_string(&status) else {
            continue;
        };
        let Some(message) = ws_event_message(crate::api::stream::CAPTURE_STATUS_EVENT, &data)
        else {
            continue;
        };
        if ws_tx.send(Message::Text(message.into())).await.is_err() {
            break;
        }
    }
}

async fn send_keyboard_led_snapshot(ws_tx: &mut InputSink) {
    let Ok(data) = serde_json::to_string(&keyboard_led_status()) else {
        return;
    };
    if let Some(message) = ws_event_message(KEYBOARD_LED_STATUS_EVENT, &data) {
        let _ = ws_tx.send(Message::Text(message.into())).await;
    }
}

fn ws_event_message(kind: &str, data: &str) -> Option<String> {
    serde_json::to_string(&WsEnvelope { kind, data }).ok()
}

// A full queue must not hold the socket after its login has ended.
async fn enqueue_report(
    queue: &mpsc::Sender<Vec<u8>>,
    report: Vec<u8>,
    session: &TransportSession,
) -> bool {
    tokio::select! {
        biased;
        _ = session.ended() => false,
        sent = queue.send(report) => sent.is_ok(),
    }
}

async fn keyboard_worker(mut queue: mpsc::Receiver<Vec<u8>>, session: TransportSession) {
    while let Some(report) = queue.recv().await {
        // Reports queued before the login ended are not executed; the release below still is.
        if !session.is_active() {
            break;
        }
        if report.len() != 8 {
            continue;
        }

        if !write_hid_blocking(move || HID.write_keyboard(&report)).await {
            drain_hid_queue(&mut queue);
        }
    }

    let _ = write_hid_blocking(|| HID.write_keyboard(&[0; 8])).await;
}

async fn mouse_worker(mut queue: mpsc::Receiver<Vec<u8>>, session: TransportSession) {
    let mut absolute_buttons_active = false;
    let mut absolute_release_report = [0_u8; 6];

    while let Some(report) = queue.recv().await {
        if !session.is_active() {
            break;
        }
        match report.len() {
            4 => {
                if !write_hid_blocking(move || HID.write_relative_mouse(&report)).await {
                    drain_hid_queue(&mut queue);
                    let _ = write_hid_blocking(|| HID.write_relative_mouse(&[0; 4])).await;
                }
            }
            6 => {
                let release_report = absolute_mouse_release_report(&report);
                let buttons_active = report.first().copied().unwrap_or_default() != 0;
                if write_hid_blocking(move || HID.write_absolute_mouse(&report)).await {
                    absolute_release_report = release_report;
                    absolute_buttons_active = buttons_active;
                } else {
                    drain_hid_queue(&mut queue);
                    if absolute_buttons_active {
                        let report = absolute_release_report;
                        if write_hid_blocking(move || HID.write_absolute_mouse(&report)).await {
                            absolute_buttons_active = false;
                        }
                    } else if buttons_active {
                        let _ =
                            write_hid_blocking(move || HID.write_absolute_mouse(&release_report))
                                .await;
                    }
                }
            }
            _ => {}
        }
    }

    let _ = write_hid_blocking(|| HID.write_relative_mouse(&[0; 4])).await;
    if absolute_buttons_active {
        let report = absolute_release_report;
        let _ = write_hid_blocking(move || HID.write_absolute_mouse(&report)).await;
    }
}

async fn write_hid_blocking<F>(write: F) -> bool
where
    F: FnOnce() -> io::Result<()> + Send + 'static,
{
    matches!(tokio::task::spawn_blocking(write).await, Ok(Ok(())))
}

fn drain_hid_queue(queue: &mut mpsc::Receiver<Vec<u8>>) -> usize {
    let mut dropped = 0;
    while queue.try_recv().is_ok() {
        dropped += 1;
    }
    dropped
}

fn open_hid(path: &str) -> io::Result<File> {
    let metadata = fs::metadata(path)?;
    if !metadata.file_type().is_char_device() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            format!("{path} is not a HID character device"),
        ));
    }

    OpenOptions::new()
        .write(true)
        .custom_flags(nix::libc::O_NONBLOCK)
        .open(path)
}

fn is_reopen_retryable_hid_error(err: &io::Error) -> bool {
    match err.kind() {
        io::ErrorKind::Interrupted
        | io::ErrorKind::NotFound
        | io::ErrorKind::TimedOut
        | io::ErrorKind::WouldBlock => true,
        _ => matches!(
            err.raw_os_error(),
            Some(nix::libc::EAGAIN) | Some(nix::libc::ENODEV) | Some(nix::libc::ENXIO)
        ),
    }
}

fn should_try_hid_recovery(err: &io::Error) -> bool {
    is_hid_endpoint_gone_error(err)
        || (is_reopen_retryable_hid_error(err) && !usb_udc_is_configured().unwrap_or(true))
}

fn is_hid_endpoint_gone_error(err: &io::Error) -> bool {
    matches!(
        err.raw_os_error(),
        Some(nix::libc::ENODEV) | Some(nix::libc::ENXIO)
    )
}

fn close_hid_slot(slot: &Mutex<Option<File>>) -> io::Result<()> {
    let mut guard = slot
        .lock()
        .map_err(|_| io::Error::other("hid device lock poisoned"))?;
    if let Some(file) = guard.take() {
        drop(file);
    }
    Ok(())
}

#[derive(Debug, PartialEq, Eq)]
enum ResetDecision {
    NotNeeded,
    Skip(&'static str),
    Reset,
}

/// Whether a failed HID write may reset the USB gadget. A reset cannot help while the host is
/// off ("not attached"), and while it sleeps ("suspended") it would break wakeup by keyboard.
/// Other states may be a stuck enumeration, reset at most once per cooldown.
fn gadget_reset_decision(
    state: Option<&str>,
    last_reset: Option<Instant>,
    now: Instant,
) -> ResetDecision {
    match state {
        Some("configured") => ResetDecision::NotNeeded,
        Some("not attached") => ResetDecision::Skip("the USB host is not attached"),
        Some("suspended") => ResetDecision::Skip("the USB host is suspended"),
        _ if last_reset
            .is_some_and(|last| now.saturating_duration_since(last) < HID_RECOVERY_COOLDOWN) =>
        {
            ResetDecision::Skip("the USB gadget was reset recently")
        }
        _ => ResetDecision::Reset,
    }
}

fn usb_udc_is_configured() -> io::Result<bool> {
    Ok(read_usb_udc_state()?.as_deref() == Some("configured"))
}

fn read_usb_udc_state() -> io::Result<Option<String>> {
    let entries = match fs::read_dir(USB_UDC_CLASS) {
        Ok(entries) => entries,
        Err(err) if err.kind() == io::ErrorKind::NotFound => return Ok(None),
        Err(err) => return Err(err),
    };

    for entry in entries {
        let entry = entry?;
        let state_path = entry.path().join("state");
        match fs::read_to_string(&state_path) {
            Ok(state) => return Ok(Some(state.trim().to_string())),
            Err(err) if err.kind() == io::ErrorKind::NotFound => continue,
            Err(err) => return Err(err),
        }
    }

    Ok(None)
}

fn run_usb_dev_restart() -> io::Result<()> {
    let output = Command::new(USB_DEV_SCRIPT)
        .arg("restart")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()?;

    if output.status.success() {
        return Ok(());
    }

    let stderr = String::from_utf8_lossy(&output.stderr);
    let stdout = String::from_utf8_lossy(&output.stdout);
    Err(io::Error::other(format!(
        "{USB_DEV_SCRIPT} restart failed with status {}: {}{}",
        output.status.code().unwrap_or(-1),
        stdout.trim(),
        stderr.trim()
    )))
}

fn wait_for_usb_udc_configured(timeout: Duration) -> io::Result<()> {
    let deadline = Instant::now() + timeout;

    loop {
        let last_state = match read_usb_udc_state()? {
            Some(state) if state == "configured" => return Ok(()),
            Some(state) => state,
            None => String::from("unknown"),
        };

        if Instant::now() >= deadline {
            return Err(io::Error::new(
                io::ErrorKind::TimedOut,
                format!(
                    "USB gadget did not reach configured state after restart; last state: {}",
                    last_state
                ),
            ));
        }

        thread::sleep(HID_RECOVERY_RETRY_DELAY);
    }
}

fn hid_unavailable_error(path: &str, err: io::Error) -> io::Error {
    io::Error::new(
        err.kind(),
        format!(
            "{path}: HID device is unavailable; reconnect USB or reset HID and try again: {err}"
        ),
    )
}

fn write_with_timeout(file: &mut File, report: &[u8]) -> io::Result<()> {
    let deadline = Instant::now() + HID_WRITE_TIMEOUT;

    loop {
        match file.write(report) {
            Ok(n) if n == report.len() => return Ok(()),
            Ok(_) => return Err(io::Error::new(io::ErrorKind::WriteZero, "short HID write")),
            Err(err) if err.kind() == io::ErrorKind::WouldBlock => {
                if Instant::now() >= deadline {
                    return Err(io::Error::new(
                        io::ErrorKind::TimedOut,
                        "HID write timed out",
                    ));
                }
                thread::sleep(HID_WRITE_RETRY_DELAY);
            }
            Err(err) => return Err(err),
        }
    }
}

fn absolute_mouse_release_report(position_report: &[u8]) -> [u8; 6] {
    let mut report = [0_u8; 6];
    if position_report.len() >= 5 {
        report[1..5].copy_from_slice(&position_report[1..5]);
    }
    report
}

pub fn mouse_jiggler_snapshot() -> Result<(bool, String)> {
    let state = MOUSE_JIGGLER
        .lock()
        .map_err(|_| AppError::Internal("mouse jiggler lock poisoned".to_string()))?;
    Ok((state.enabled, state.mode.clone()))
}

/// Resume a jiggler that was enabled before the backend restarted. Its setting survives a
/// reboot, so it must run again without being set anew.
pub fn start_persisted_mouse_jiggler() {
    let should_spawn = MOUSE_JIGGLER
        .lock()
        .map(|mut state| state.claim_loop())
        .unwrap_or(false);
    if should_spawn {
        tokio::spawn(mouse_jiggler_loop());
    }
}

pub fn set_mouse_jiggler(enabled: bool, mode: &str) -> Result<()> {
    if enabled {
        let mode = validate_jiggler_mode(mode)?;
        fs::write(MOUSE_JIGGLER_CONFIG, mode.as_bytes())?;

        let should_spawn = {
            let mut state = MOUSE_JIGGLER
                .lock()
                .map_err(|_| AppError::Internal("mouse jiggler lock poisoned".to_string()))?;
            state.enabled = true;
            state.mode = mode;
            state.claim_loop()
        };

        if should_spawn {
            tokio::spawn(mouse_jiggler_loop());
        }
    } else {
        remove_file_if_exists(MOUSE_JIGGLER_CONFIG)?;
        let mut state = MOUSE_JIGGLER
            .lock()
            .map_err(|_| AppError::Internal("mouse jiggler lock poisoned".to_string()))?;
        state.enabled = false;
        state.mode = JIGGLER_MODE_RELATIVE.to_string();
        state.last_updated = Instant::now();
    }

    Ok(())
}

fn touch_mouse_jiggler() {
    if let Ok(mut state) = MOUSE_JIGGLER.lock()
        && state.running
    {
        state.last_updated = Instant::now();
    }
}

async fn mouse_jiggler_loop() {
    loop {
        tokio::time::sleep(MOUSE_JIGGLER_INTERVAL).await;
        let mode = {
            let Ok(mut state) = MOUSE_JIGGLER.lock() else {
                return;
            };
            if !state.enabled {
                state.running = false;
                return;
            }
            if state.last_updated.elapsed() <= MOUSE_JIGGLER_INTERVAL {
                continue;
            }
            state.last_updated = Instant::now();
            state.mode.clone()
        };

        let _ = tokio::task::spawn_blocking(move || move_mouse_jiggler(&mode)).await;
    }
}

fn move_mouse_jiggler(mode: &str) -> io::Result<()> {
    if mode == JIGGLER_MODE_ABSOLUTE {
        HID.write_absolute_mouse(&[0x00, 0x00, 0x3f, 0x00, 0x3f, 0x00])?;
        thread::sleep(Duration::from_millis(100));
        HID.write_absolute_mouse(&[0x00, 0xff, 0x3f, 0xff, 0x3f, 0x00])
    } else {
        HID.write_relative_mouse(&[0x00, 0x0a, 0x0a, 0x00])?;
        thread::sleep(Duration::from_millis(100));
        HID.write_relative_mouse(&[0x00, 0xf6, 0xf6, 0x00])
    }
}

fn validate_jiggler_mode(mode: &str) -> Result<String> {
    let mode = normalize_jiggler_mode(mode);
    if mode == JIGGLER_MODE_RELATIVE || mode == JIGGLER_MODE_ABSOLUTE {
        Ok(mode)
    } else {
        Err(AppError::BadRequest(
            "invalid mouse jiggler mode".to_string(),
        ))
    }
}

fn normalize_jiggler_mode(mode: &str) -> String {
    match mode.trim() {
        JIGGLER_MODE_ABSOLUTE => JIGGLER_MODE_ABSOLUTE.to_string(),
        JIGGLER_MODE_RELATIVE | "" => JIGGLER_MODE_RELATIVE.to_string(),
        other => other.to_string(),
    }
}

fn remove_file_if_exists(path: &str) -> Result<()> {
    match fs::remove_file(path) {
        Ok(()) => Ok(()),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(err) => Err(err.into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_persisted_jiggler_claims_one_loop_at_start() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("mouse-jiggler");
        let mut absent = MouseJiggler::from_config_at(&path);
        assert!(!absent.enabled);
        assert!(!absent.claim_loop());

        fs::write(&path, b"absolute\n").unwrap();
        let mut persisted = MouseJiggler::from_config_at(&path);
        assert!(persisted.enabled);
        assert_eq!(persisted.mode, JIGGLER_MODE_ABSOLUTE);
        // A restart finds the setting enabled but no loop running.
        assert!(!persisted.running);
        assert!(persisted.claim_loop());
        assert!(persisted.running);
        // A second start, or enabling it again, does not add a second loop.
        assert!(!persisted.claim_loop());
    }

    #[test]
    fn the_usb_gadget_is_reset_only_when_it_can_help_and_not_too_often() {
        let now = Instant::now();
        let recently = now.checked_sub(Duration::from_secs(10));
        let long_ago = now.checked_sub(HID_RECOVERY_COOLDOWN + Duration::from_secs(1));
        assert_eq!(
            gadget_reset_decision(Some("configured"), None, now),
            ResetDecision::NotNeeded
        );
        for state in ["not attached", "suspended"] {
            assert!(matches!(
                gadget_reset_decision(Some(state), None, now),
                ResetDecision::Skip(_)
            ));
        }
        for state in [Some("default"), Some("addressed"), Some("powered"), None] {
            assert_eq!(
                gadget_reset_decision(state, None, now),
                ResetDecision::Reset
            );
            assert_eq!(
                gadget_reset_decision(state, long_ago, now),
                ResetDecision::Reset
            );
            if recently.is_some() {
                assert!(matches!(
                    gadget_reset_decision(state, recently, now),
                    ResetDecision::Skip(_)
                ));
            }
        }
    }

    #[test]
    fn decodes_the_lock_bits_of_an_output_report() {
        let status = led_status_from_report(0b0000_0101);
        assert!(status.num_lock);
        assert!(!status.caps_lock);
        assert!(status.scroll_lock);
        assert!(status.known);
        assert!(!status.updated_at.is_empty());

        // Bits 3-7 are compose/kana/padding and carry no lock state.
        let status = led_status_from_report(0b1111_1000);
        assert!(!status.num_lock && !status.caps_lock && !status.scroll_lock);
    }

    #[test]
    fn reports_a_change_only_when_the_lock_state_changes() {
        let store = Mutex::new(KeyboardLedStatus::default());

        // The first report is news even when every lock is off.
        assert!(apply_led_report(&store, 0).is_some());
        assert!(apply_led_report(&store, 0).is_none());

        let changed = apply_led_report(&store, 0x02).unwrap();
        assert!(changed.caps_lock && changed.known);
        assert!(apply_led_report(&store, 0x02).is_none());
        assert!(apply_led_report(&store, 0x03).is_some());
    }

    #[test]
    fn led_status_serializes_with_the_names_the_web_ui_reads() {
        let json = serde_json::to_value(led_status_from_report(0x01)).unwrap();
        assert_eq!(json["numLock"], true);
        assert_eq!(json["capsLock"], false);
        assert_eq!(json["scrollLock"], false);
        assert_eq!(json["known"], true);
        assert!(json["updatedAt"].is_string());

        let unknown = serde_json::to_value(KeyboardLedStatus::default()).unwrap();
        assert_eq!(unknown["known"], false);
    }

    #[test]
    fn validates_jiggler_modes() {
        assert_eq!(validate_jiggler_mode("relative").unwrap(), "relative");
        assert_eq!(validate_jiggler_mode("absolute").unwrap(), "absolute");
        assert!(validate_jiggler_mode("diagonal").is_err());
    }
}
