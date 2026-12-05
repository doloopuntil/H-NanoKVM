use axum::{
    Extension, Json,
    body::Body,
    extract::State,
    extract::connect_info::ConnectInfo,
    http::{HeaderMap, Method, Request, StatusCode, Uri, header},
    middleware::Next,
    response::{IntoResponse, Response},
};

use crate::{
    AppError,
    auth::session::{Session, SessionLifetime},
    config::Config,
    error::{ApiResponse, InternalErrorDetail},
    http::{access::required_role, proxy::ClientInfo, tls::ClientAddr},
    state::AppState,
    ws::origin::is_host_origin,
};

#[derive(Debug, Clone)]
pub struct CurrentSession(pub Session);

/// Refusal message for an unenrolled session while `security.require_totp` is
/// on. The frontend matches on it to redirect to enrolment.
pub const ENROLMENT_REQUIRED: &str = "two-factor enrolment required";

#[derive(Clone)]
pub(crate) struct TransportSession {
    lifetime: Option<SessionLifetime>,
}

impl TransportSession {
    pub(crate) fn capture(
        config: &Config,
        current: Option<Extension<CurrentSession>>,
    ) -> crate::Result<Self> {
        if config.auth_disabled() {
            return Ok(Self { lifetime: None });
        }
        let Some(Extension(CurrentSession(session))) = current else {
            return Err(AppError::Unauthorized);
        };
        let lifetime = session.lifetime();
        if !lifetime.is_active() {
            return Err(AppError::Unauthorized);
        }
        Ok(Self {
            lifetime: Some(lifetime),
        })
    }

    pub(crate) fn is_active(&self) -> bool {
        self.lifetime
            .as_ref()
            .is_none_or(SessionLifetime::is_active)
    }

    pub(crate) async fn ended(&self) {
        match &self.lifetime {
            Some(lifetime) => {
                lifetime.ended().await;
            }
            None => std::future::pending::<()>().await,
        }
    }
}

pub async fn protected(
    State(state): State<AppState>,
    mut req: Request<Body>,
    next: Next,
) -> Response {
    if state.config.auth_disabled() {
        return next.run(req).await;
    }

    let Some(token) = bearer_or_cookie(req.headers()) else {
        return AppError::Unauthorized.into_response();
    };

    let Some(session) = state.sessions.validate(&token).await else {
        return AppError::Unauthorized.into_response();
    };

    if session.role < required_role(req.method(), req.uri().path()) {
        return AppError::Forbidden("this account's role does not allow that".to_string())
            .into_response();
    }

    if state.config.security.require_csrf && is_state_changing(req.method()) {
        let csrf_header = req
            .headers()
            .get("x-csrf-token")
            .and_then(|value| value.to_str().ok());
        let csrf_ok = csrf_header
            .map(|value| crate::api::network::constant_time_eq(value, session.csrf_token.as_str()))
            .unwrap_or(false);
        if !csrf_ok {
            return AppError::Forbidden("missing or invalid CSRF token".to_string())
                .into_response();
        }
        let forwarded_https = ClientInfo::from_request(&state, req.extensions(), req.headers())
            .and_then(|client| client.forwarded_https);
        if !validate_http_origin(req.headers(), &state.config, forwarded_https) {
            return AppError::Forbidden("invalid request origin".to_string()).into_response();
        }
    }

    if enrolment_required(&state, &session.username)
        && !allowed_while_unenrolled(req.method(), req.uri().path())
    {
        return AppError::Forbidden(ENROLMENT_REQUIRED.to_string()).into_response();
    }

    req.extensions_mut().insert(CurrentSession(session));
    next.run(req).await
}

/// Evaluated per request, so enrolling or clearing the policy applies at once.
/// An unreadable account file counts as unenrolled: the policy fails closed.
fn enrolment_required(state: &AppState, username: &str) -> bool {
    state.require_totp() && !state.accounts.totp_enabled(username).unwrap_or(false)
}

/// Enough to enrol, and to leave. Deliberately excludes the policy toggle.
fn allowed_while_unenrolled(method: &Method, path: &str) -> bool {
    matches!(
        (method, path),
        (&Method::GET, "/api/auth/account")
            | (&Method::GET, "/api/auth/totp")
            | (&Method::POST, "/api/auth/totp/enroll")
            | (&Method::POST, "/api/auth/totp/confirm")
            | (&Method::POST, "/api/auth/logout")
    )
}

pub async fn picoclaw_internal(req: Request<Body>, next: Next) -> Response {
    let remote = req
        .extensions()
        .get::<ConnectInfo<ClientAddr>>()
        .map(|ConnectInfo(ClientAddr(addr))| *addr);
    if crate::api::picoclaw::has_valid_loopback_internal_token(req.headers(), remote) {
        return next.run(req).await;
    }
    AppError::Unauthorized.into_response()
}

/// For routes that unauthenticated callers reach: an internal error is
/// reported as such, while its text (paths, I/O and configuration detail) goes
/// only to the log.
pub async fn conceal_internal_errors(req: Request<Body>, next: Next) -> Response {
    let path = req.uri().path().to_string();
    let response = next.run(req).await;
    let Some(InternalErrorDetail(detail)) = response.extensions().get::<InternalErrorDetail>()
    else {
        return response;
    };
    tracing::warn!(path, error = ?detail, "internal error on a public route");
    (
        StatusCode::OK,
        Json(ApiResponse::<()>::err(-500, "internal error")),
    )
        .into_response()
}

fn is_state_changing(method: &Method) -> bool {
    matches!(
        *method,
        Method::POST | Method::PUT | Method::PATCH | Method::DELETE
    )
}

fn validate_http_origin(
    headers: &HeaderMap,
    config: &Config,
    forwarded_https: Option<bool>,
) -> bool {
    if let Some(value) = headers.get(header::ORIGIN) {
        let Ok(origin) = value.to_str() else {
            return false;
        };
        return is_allowed_origin(origin, headers, config, forwarded_https);
    }

    if let Some(value) = headers.get(header::REFERER) {
        let Ok(referer) = value.to_str() else {
            return false;
        };
        let Some(origin) = normalize_origin(referer) else {
            return false;
        };
        return is_allowed_origin(&origin, headers, config, forwarded_https);
    }

    true
}

fn is_allowed_origin(
    origin: &str,
    headers: &HeaderMap,
    config: &Config,
    forwarded_https: Option<bool>,
) -> bool {
    let Some(origin) = normalize_origin(origin) else {
        return false;
    };
    if config
        .security
        .allowed_origins
        .iter()
        .filter_map(|item| normalize_origin(item))
        .any(|item| item == origin)
    {
        return true;
    }

    let Some(host) = headers
        .get(header::HOST)
        .and_then(|value| value.to_str().ok())
    else {
        return false;
    };
    is_host_origin(&origin, host, forwarded_https)
}

fn normalize_origin(value: &str) -> Option<String> {
    let uri = value.parse::<Uri>().ok()?;
    let scheme = uri.scheme_str()?;
    let authority = uri.authority()?.as_str();
    Some(format!("{scheme}://{authority}"))
}

fn bearer_or_cookie(headers: &HeaderMap) -> Option<String> {
    if let Some(auth) = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        && let Some(token) = auth.strip_prefix("Bearer ")
    {
        return Some(token.to_string());
    }

    let cookie = headers.get(header::COOKIE)?.to_str().ok()?;
    for item in cookie.split(';') {
        let item = item.trim();
        if let Some(token) = item.strip_prefix("nano-kvm-token=") {
            return Some(token.to_string());
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use axum::http::HeaderValue;

    use super::*;

    #[test]
    fn validates_same_host_origin() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, HeaderValue::from_static("kvm.local"));
        headers.insert(header::ORIGIN, HeaderValue::from_static("http://kvm.local"));

        assert!(validate_http_origin(&headers, &Config::default(), None));
    }

    #[test]
    fn rejects_cross_host_origin() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, HeaderValue::from_static("kvm.local"));
        headers.insert(
            header::ORIGIN,
            HeaderValue::from_static("http://evil.local"),
        );

        assert!(!validate_http_origin(&headers, &Config::default(), None));
    }

    #[test]
    fn validates_same_host_referer() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, HeaderValue::from_static("kvm.local"));
        headers.insert(
            header::REFERER,
            HeaderValue::from_static("https://kvm.local/settings"),
        );

        assert!(validate_http_origin(&headers, &Config::default(), None));
    }

    #[test]
    fn an_origin_or_referer_that_is_not_text_is_refused_not_ignored() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, HeaderValue::from_static("kvm.local"));
        headers.insert(
            header::ORIGIN,
            HeaderValue::from_bytes(b"http://\xff").unwrap(),
        );
        assert!(!validate_http_origin(&headers, &Config::default(), None));

        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, HeaderValue::from_static("kvm.local"));
        headers.insert(
            header::REFERER,
            HeaderValue::from_bytes(b"http://\xff").unwrap(),
        );
        assert!(!validate_http_origin(&headers, &Config::default(), None));
    }

    #[test]
    fn allows_non_browser_requests_without_origin_headers() {
        assert!(validate_http_origin(
            &HeaderMap::new(),
            &Config::default(),
            None
        ));
    }

    #[test]
    fn unenrolled_whitelist_excludes_anything_that_weakens_the_policy() {
        for (method, path) in [
            (Method::POST, "/api/auth/totp/required"),
            (Method::DELETE, "/api/auth/totp"),
            (Method::POST, "/api/auth/totp/backup-codes"),
            (Method::POST, "/api/auth/password"),
            (Method::GET, "/api/ws"),
            (Method::HEAD, "/api/auth/totp"),
        ] {
            assert!(!allowed_while_unenrolled(&method, path), "{method} {path}");
        }
    }

    mod enrolment_gate {
        use axum::{
            body::{Body, to_bytes},
            http::{HeaderValue, StatusCode},
        };
        use tower::ServiceExt;

        use super::*;
        use crate::{auth::password::TotpConfig, http::routes};

        async fn state() -> (tempfile::TempDir, AppState, Session) {
            let dir = tempfile::tempdir().unwrap();
            let mut config = Config::default();
            config.paths.account_file = dir.path().canonicalize().unwrap().join("pwd");
            let state = AppState::new(config).await.unwrap();
            state
                .accounts
                .set_account("operator", "correct horse battery")
                .unwrap();
            let session = state
                .sessions
                .issue("operator", crate::auth::role::Role::Admin, 900)
                .await;
            (dir, state, session)
        }

        fn enrol(state: &AppState) {
            let totp = TotpConfig {
                secret: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ".to_string(),
                backup_codes: vec![],
                enrolled_at: 0,
            };
            state.accounts.set_totp("operator", totp).unwrap();
        }

        async fn call(
            state: &AppState,
            session: &Session,
            method: Method,
            path: &str,
            body: &'static str,
        ) -> (StatusCode, String) {
            let req = Request::builder()
                .method(method)
                .uri(path)
                .header(header::AUTHORIZATION, format!("Bearer {}", session.token))
                .header(
                    "x-csrf-token",
                    HeaderValue::from_str(&session.csrf_token).unwrap(),
                )
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(body))
                .unwrap();
            let rsp = routes::build(state.clone()).oneshot(req).await.unwrap();
            let status = rsp.status();
            let bytes = to_bytes(rsp.into_body(), usize::MAX).await.unwrap();
            (status, String::from_utf8_lossy(&bytes).into_owned())
        }

        fn gated((status, body): &(StatusCode, String)) -> bool {
            *status == StatusCode::FORBIDDEN && body.contains(ENROLMENT_REQUIRED)
        }

        #[tokio::test]
        async fn unenrolled_session_is_confined_while_the_policy_is_on() {
            let (_dir, state, session) = state().await;
            state.set_require_totp(true);

            let other = call(&state, &session, Method::GET, "/api/vm/session-lock", "").await;
            assert!(gated(&other), "{other:?}");

            for path in ["/api/auth/totp", "/api/auth/account"] {
                let allowed = call(&state, &session, Method::GET, path, "").await;
                assert!(!gated(&allowed), "{path}: {allowed:?}");
            }
        }

        #[tokio::test]
        async fn confined_session_cannot_switch_the_policy_off() {
            let (_dir, state, session) = state().await;
            state.set_require_totp(true);

            let body = r#"{"required": false}"#;
            let rsp = call(
                &state,
                &session,
                Method::POST,
                "/api/auth/totp/required",
                body,
            )
            .await;

            assert!(gated(&rsp), "{rsp:?}");
            assert!(state.require_totp(), "policy must still be on");
        }

        #[tokio::test]
        async fn enrolling_lifts_the_restriction_for_the_same_session() {
            let (_dir, state, session) = state().await;
            state.set_require_totp(true);
            let path = "/api/vm/session-lock";
            assert!(gated(&call(&state, &session, Method::GET, path, "").await));

            enrol(&state);

            let rsp = call(&state, &session, Method::GET, path, "").await;
            assert_eq!(rsp.0, StatusCode::OK, "{rsp:?}");
        }

        #[tokio::test]
        async fn unenrolled_accounts_are_unrestricted_without_the_policy() {
            let (_dir, state, session) = state().await;

            let rsp = call(&state, &session, Method::GET, "/api/vm/session-lock", "").await;

            assert_eq!(rsp.0, StatusCode::OK, "{rsp:?}");
        }
    }

    #[tokio::test]
    async fn enabled_transport_auth_requires_a_live_captured_session() {
        let config = Config::default();
        assert!(TransportSession::capture(&config, None).is_err());
        let store = crate::auth::session::SessionStore::new();
        let session = store
            .issue("admin", crate::auth::role::Role::Admin, 60)
            .await;
        let guard =
            TransportSession::capture(&config, Some(Extension(CurrentSession(session.clone()))))
                .unwrap();
        assert!(guard.is_active());
        store.revoke(&session.token).await;
        guard.ended().await;
        assert!(!guard.is_active());
        assert!(
            TransportSession::capture(&config, Some(Extension(CurrentSession(session)))).is_err()
        );
    }

    #[tokio::test]
    async fn transport_auth_bypass_requires_both_explicit_configuration_switches() {
        let mut enabled = Config::default();
        enabled.security.allow_auth_disable = true;
        assert!(TransportSession::capture(&enabled, None).is_err());
        let mut config = Config {
            authentication: "disable".into(),
            ..Config::default()
        };
        config.security.allow_auth_disable = false;
        assert!(TransportSession::capture(&config, None).is_err());
        config.security.allow_auth_disable = true;
        let guard = TransportSession::capture(&config, None).unwrap();
        assert!(guard.is_active());
        assert!(
            tokio::time::timeout(std::time::Duration::from_millis(10), guard.ended())
                .await
                .is_err()
        );
    }

    mod roles {
        use axum::{
            body::{Body, to_bytes},
            http::{HeaderValue, StatusCode},
        };
        use tower::ServiceExt;

        use super::*;
        use crate::{auth::role::Role, http::routes};

        const DENIED: &str = "role does not allow";

        async fn state() -> (tempfile::TempDir, AppState) {
            let dir = tempfile::tempdir().unwrap();
            let mut config = Config::default();
            config.paths.account_file = dir.path().canonicalize().unwrap().join("pwd");
            let state = AppState::new(config).await.unwrap();
            state
                .accounts
                .set_account("owner", "correct horse battery")
                .unwrap();
            for (name, role) in [("watcher", Role::Viewer), ("driver", Role::Operator)] {
                state
                    .accounts
                    .create_user(name, "correct horse battery", role)
                    .unwrap();
            }
            (dir, state)
        }

        async fn call(
            state: &AppState,
            session: &Session,
            method: Method,
            path: &str,
            body: &'static str,
        ) -> (StatusCode, String) {
            let req = Request::builder()
                .method(method)
                .uri(path)
                .header(header::AUTHORIZATION, format!("Bearer {}", session.token))
                .header(
                    "x-csrf-token",
                    HeaderValue::from_str(&session.csrf_token).unwrap(),
                )
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(body))
                .unwrap();
            let mut req = req;
            req.extensions_mut()
                .insert(ConnectInfo(ClientAddr("192.0.2.10:50000".parse().unwrap())));
            let rsp = routes::build(state.clone()).oneshot(req).await.unwrap();
            let status = rsp.status();
            let bytes = to_bytes(rsp.into_body(), usize::MAX).await.unwrap();
            (status, String::from_utf8_lossy(&bytes).into_owned())
        }

        fn denied((status, body): &(StatusCode, String)) -> bool {
            *status == StatusCode::FORBIDDEN && body.contains(DENIED)
        }

        #[tokio::test]
        async fn a_viewer_reaches_only_the_picture_and_its_own_login() {
            let (_dir, state) = state().await;
            let session = state.sessions.issue("watcher", Role::Viewer, 900).await;

            let account = call(&state, &session, Method::GET, "/api/auth/account", "").await;
            assert!(!denied(&account), "{account:?}");
            assert!(account.1.contains("viewer"), "{account:?}");

            for (method, path) in [
                (Method::POST, "/api/hid/paste"),
                (Method::POST, "/api/vm/gpio"),
                (Method::POST, "/api/storage/image/mount"),
                (Method::GET, "/api/storage/image"),
                (Method::GET, "/api/vm/terminal"),
                (Method::POST, "/api/vm/system/reboot"),
                (Method::GET, "/api/auth/users"),
            ] {
                let rsp = call(&state, &session, method.clone(), path, "{}").await;
                assert!(denied(&rsp), "{method} {path}: {rsp:?}");
            }
        }

        #[tokio::test]
        async fn an_operator_uses_the_target_but_not_the_device() {
            let (_dir, state) = state().await;
            let session = state.sessions.issue("driver", Role::Operator, 900).await;

            for (method, path) in [
                (Method::POST, "/api/hid/paste"),
                (Method::POST, "/api/vm/gpio"),
                (Method::GET, "/api/storage/image"),
            ] {
                let rsp = call(&state, &session, method.clone(), path, "{}").await;
                assert!(!denied(&rsp), "{method} {path}: {rsp:?}");
            }
            for (method, path) in [
                (Method::GET, "/api/vm/terminal"),
                (Method::POST, "/api/vm/system/reboot"),
                (Method::POST, "/api/storage/image/delete"),
                (Method::POST, "/api/application/install"),
                (Method::GET, "/api/auth/users"),
                (Method::POST, "/api/auth/users"),
            ] {
                let rsp = call(&state, &session, method.clone(), path, "{}").await;
                assert!(denied(&rsp), "{method} {path}: {rsp:?}");
            }
        }

        #[tokio::test]
        async fn an_admin_manages_accounts_and_a_change_ends_the_old_sessions() {
            let (_dir, state) = state().await;
            let admin = state.sessions.issue("owner", Role::Admin, 900).await;
            let watcher = state.sessions.issue("watcher", Role::Viewer, 900).await;

            let list = call(&state, &admin, Method::GET, "/api/auth/users", "").await;
            assert_eq!(list.0, StatusCode::OK, "{list:?}");
            assert!(
                list.1.contains("watcher") && list.1.contains("driver"),
                "{list:?}"
            );
            assert!(!list.1.contains("password"), "{list:?}");

            let promoted = call(
                &state,
                &admin,
                Method::POST,
                "/api/auth/users/watcher/role",
                r#"{"role":"operator"}"#,
            )
            .await;
            assert_eq!(promoted.0, StatusCode::OK, "{promoted:?}");
            assert_eq!(
                state.accounts.role_of("watcher").unwrap(),
                Some(Role::Operator)
            );
            // The old session still says Viewer, so it ends and the user signs in again.
            assert!(state.sessions.validate(&watcher.token).await.is_none());
        }

        #[tokio::test]
        async fn an_admin_cannot_remove_the_last_admin_or_themselves() {
            let (_dir, state) = state().await;
            let admin = state.sessions.issue("owner", Role::Admin, 900).await;

            let own = call(&state, &admin, Method::DELETE, "/api/auth/users/owner", "").await;
            assert!(own.1.contains("your own account"), "{own:?}");

            let demote = call(
                &state,
                &admin,
                Method::POST,
                "/api/auth/users/owner/role",
                r#"{"role":"viewer"}"#,
            )
            .await;
            assert!(demote.1.contains("administrator"), "{demote:?}");
            assert_eq!(state.accounts.role_of("owner").unwrap(), Some(Role::Admin));
        }

        #[tokio::test]
        async fn a_reset_password_ends_that_accounts_sessions_and_keeps_its_role() {
            let (_dir, state) = state().await;
            let admin = state.sessions.issue("owner", Role::Admin, 900).await;
            let driver = state.sessions.issue("driver", Role::Operator, 900).await;

            let reset = call(
                &state,
                &admin,
                Method::POST,
                "/api/auth/users/driver/password",
                r#"{"password":"a brand new password","adminPassword":"wrong"}"#,
            )
            .await;
            assert!(
                reset.1.contains("invalid username or password"),
                "{reset:?}"
            );
            assert!(state.sessions.validate(&driver.token).await.is_some());

            let reset = call(
                &state,
                &admin,
                Method::POST,
                "/api/auth/users/driver/password",
                r#"{"password":"a brand new password","adminPassword":"correct horse battery"}"#,
            )
            .await;
            assert!(reset.1.contains("\"code\":0"), "{reset:?}");
            assert!(state.sessions.validate(&driver.token).await.is_none());
            assert!(
                state
                    .accounts
                    .verify("driver", "a brand new password")
                    .unwrap()
            );
            assert_eq!(
                state.accounts.role_of("driver").unwrap(),
                Some(Role::Operator)
            );
        }
    }
}
