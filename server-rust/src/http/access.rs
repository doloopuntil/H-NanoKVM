//! Which role a protected route needs.
//!
//! The table lists only what a Viewer or an Operator may reach; any route
//! missing from it needs an Admin, so a new route is closed until someone
//! opens it here. `docs/development/user-roles-proposal.md` explains each
//! entry; `docs/guide/sign-in.md` describes the roles for users.

use axum::http::Method;

use crate::auth::role::Role;

pub fn required_role(method: &Method, path: &str) -> Role {
    // axum answers HEAD with the GET handler.
    let get = *method == Method::GET || *method == Method::HEAD;
    let post = *method == Method::POST;
    let delete = *method == Method::DELETE;

    match path {
        // A login manages itself.
        "/api/auth/account" | "/api/auth/totp" if get => Role::Viewer,
        "/api/auth/totp" if delete => Role::Viewer,
        "/api/auth/logout"
        | "/api/auth/totp/enroll"
        | "/api/auth/totp/confirm"
        | "/api/auth/totp/backup-codes"
            if post =>
        {
            Role::Viewer
        }
        "/api/auth/password" if get || post => Role::Viewer,
        "/api/auth/preferences" if get || post => Role::Viewer,

        // The picture, and what the page needs to draw it.
        "/api/stream/mjpeg" | "/api/stream/h264" | "/api/stream/h264/direct" if get => Role::Viewer,
        // Input frames from a Viewer are dropped inside the socket.
        "/api/ws" if get => Role::Viewer,
        "/api/vm/info"
        | "/api/vm/hardware"
        | "/api/vm/monitor"
        | "/api/vm/reboot-pending"
        | "/api/vm/hostname"
        | "/api/vm/mdns"
        | "/api/vm/web-title"
        | "/api/vm/oled"
        | "/api/vm/gpio"
        | "/api/application/version"
        | "/api/system-update/version"
            if get =>
        {
            Role::Viewer
        }
        "/api/vm/session-lock/touch" if post => Role::Viewer,

        // Using the target machine.
        "/api/hid/paste"
        | "/api/hid/reset"
        | "/api/hid/mode"
        | "/api/vm/screen"
        | "/api/vm/hdmi/reset"
        | "/api/vm/gpio"
        | "/api/network/wol"
        | "/api/stream/mjpeg/detect"
        | "/api/stream/mjpeg/detect/stop"
        | "/api/storage/image/mount"
        | "/api/storage/usb/reconnect"
            if post =>
        {
            Role::Operator
        }
        "/api/hid/mode"
        | "/api/hid/leds"
        | "/api/hid/shortcuts"
        | "/api/vm/hdmi"
        | "/api/network/wol/mac"
        | "/api/storage/image"
        | "/api/storage/image/mounted"
        | "/api/storage/cdrom"
            if get =>
        {
            Role::Operator
        }
        "/api/vm/mouse-jiggler" | "/api/vm/mouse-jiggler/" if get || post => Role::Operator,

        _ => Role::Admin,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn role(method: Method, path: &str) -> Role {
        required_role(&method, path)
    }

    #[test]
    fn unknown_routes_need_an_admin() {
        for path in ["/api/nothing", "/api/vm/terminal", "/api/auth/users", ""] {
            assert_eq!(role(Method::GET, path), Role::Admin, "{path}");
            assert_eq!(role(Method::POST, path), Role::Admin, "{path}");
        }
    }

    #[test]
    fn a_route_opened_for_one_method_stays_closed_for_the_others() {
        assert_eq!(role(Method::GET, "/api/vm/hostname"), Role::Viewer);
        assert_eq!(role(Method::POST, "/api/vm/hostname"), Role::Admin);
        assert_eq!(role(Method::GET, "/api/vm/mdns"), Role::Viewer);
        assert_eq!(role(Method::POST, "/api/vm/mdns"), Role::Admin);
        assert_eq!(role(Method::GET, "/api/vm/gpio"), Role::Viewer);
        assert_eq!(role(Method::POST, "/api/vm/gpio"), Role::Operator);
        assert_eq!(role(Method::DELETE, "/api/vm/gpio"), Role::Admin);
        assert_eq!(role(Method::GET, "/api/network/wol/mac"), Role::Operator);
        assert_eq!(role(Method::DELETE, "/api/network/wol/mac"), Role::Admin);
        assert_eq!(role(Method::POST, "/api/hid/shortcut"), Role::Admin);
        assert_eq!(
            role(Method::DELETE, "/api/storage/image/mount"),
            Role::Admin
        );
    }

    #[test]
    fn head_follows_get() {
        assert_eq!(role(Method::HEAD, "/api/stream/mjpeg"), Role::Viewer);
        assert_eq!(role(Method::HEAD, "/api/vm/terminal"), Role::Admin);
    }

    #[test]
    fn the_console_is_open_to_a_viewer_and_input_is_not() {
        assert_eq!(role(Method::GET, "/api/ws"), Role::Viewer);
        assert_eq!(role(Method::GET, "/api/stream/h264"), Role::Viewer);
        assert_eq!(role(Method::POST, "/api/hid/paste"), Role::Operator);
        assert_eq!(role(Method::POST, "/api/hid/reset"), Role::Operator);
    }

    #[test]
    fn running_code_and_changing_the_device_need_an_admin() {
        for (method, path) in [
            (Method::GET, "/api/vm/terminal"),
            (Method::POST, "/api/vm/script/run"),
            (Method::POST, "/api/vm/system/reboot"),
            (Method::POST, "/api/vm/system/poweroff"),
            (Method::POST, "/api/application/install"),
            (Method::POST, "/api/system-update/install"),
            (Method::POST, "/api/vm/ssh/enable"),
            (Method::POST, "/api/system/firewall"),
            (Method::POST, "/api/system/wireguard"),
            (Method::POST, "/api/storage/image/delete"),
            (Method::POST, "/api/download/image"),
            (Method::GET, "/api/picoclaw/gateway/ws"),
            (Method::POST, "/api/auth/totp/required"),
            (Method::POST, "/api/auth/users"),
        ] {
            assert_eq!(role(method.clone(), path), Role::Admin, "{method} {path}");
        }
    }

    #[test]
    fn everyone_can_manage_their_own_login() {
        for (method, path) in [
            (Method::GET, "/api/auth/account"),
            (Method::POST, "/api/auth/logout"),
            (Method::POST, "/api/auth/password"),
            (Method::GET, "/api/auth/preferences"),
            (Method::POST, "/api/auth/preferences"),
            (Method::GET, "/api/auth/totp"),
            (Method::DELETE, "/api/auth/totp"),
            (Method::POST, "/api/auth/totp/enroll"),
        ] {
            assert_eq!(role(method.clone(), path), Role::Viewer, "{method} {path}");
        }
    }
}
