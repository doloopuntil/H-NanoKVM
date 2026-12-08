//! Physical approval of the first account: a short press of the user button opens a window
//! that the account creation consumes. A unit without a button needs no approval.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};

/// How long a press stays valid.
pub const WINDOW_MS: u64 = 5 * 60 * 1000;

static PRESENT: AtomicBool = AtomicBool::new(false);
/// End of the open window on the monotonic clock; 0 when none is open.
static UNTIL: AtomicU64 = AtomicU64::new(0);

pub(super) fn set_present(present: bool) {
    PRESENT.store(present, Ordering::Relaxed);
}

pub(super) fn approve(now_ms: u64) {
    UNTIL.store(now_ms.saturating_add(WINDOW_MS).max(1), Ordering::Relaxed);
}

/// True when a press is needed: the unit has a working button.
pub fn required() -> bool {
    PRESENT.load(Ordering::Relaxed)
}

/// True while a press is waiting to be used.
pub fn approved(now_ms: u64) -> bool {
    UNTIL.load(Ordering::Relaxed) > now_ms
}

/// Uses the press; false if there is none. Only one caller can win.
pub fn consume(now_ms: u64) -> bool {
    let until = UNTIL.load(Ordering::Relaxed);
    until > now_ms
        && UNTIL
            .compare_exchange(until, 0, Ordering::Relaxed, Ordering::Relaxed)
            .is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_press_is_used_once_and_expires() {
        approve(1000);
        assert!(approved(1000 + WINDOW_MS - 1));
        assert!(!approved(1000 + WINDOW_MS));
        assert!(consume(2000));
        assert!(!consume(2000));
        approve(1000);
        assert!(!consume(1000 + WINDOW_MS));
    }
}
