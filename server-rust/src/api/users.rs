//! Administrator-only account management.

use axum::{
    Extension, Json,
    extract::{Path, State},
    response::IntoResponse,
};
use serde::{Deserialize, Serialize};

use crate::{
    AppError, Result,
    api::account::verify_password_limited,
    auth::{
        password::{Account, MAX_PASSWORD_BYTES},
        role::Role,
    },
    error::ApiResponse,
    http::{middleware::CurrentSession, proxy::ClientInfo},
    state::AppState,
    system::audit,
};

#[derive(Debug, Serialize)]
pub struct UserRsp {
    pub username: String,
    pub role: Role,
    #[serde(rename = "totpEnabled")]
    pub totp_enabled: bool,
}

impl From<Account> for UserRsp {
    fn from(account: Account) -> Self {
        Self {
            username: account.username,
            role: account.role,
            totp_enabled: account.totp.is_some(),
        }
    }
}

#[derive(Debug, Deserialize)]
pub struct CreateUserReq {
    pub username: String,
    pub password: String,
    pub role: String,
}

#[derive(Debug, Deserialize)]
pub struct SetRoleReq {
    pub role: String,
}

#[derive(Debug, Deserialize)]
pub struct ResetPasswordReq {
    pub password: String,
    /// The signed-in administrator's own password.
    #[serde(rename = "adminPassword")]
    pub admin_password: String,
}

fn parse_role(value: &str) -> Result<Role> {
    Role::parse(value).ok_or_else(|| AppError::BadRequest("unknown role".to_string()))
}

async fn blocking<T, F>(work: F) -> Result<T>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T> + Send + 'static,
{
    tokio::task::spawn_blocking(work)
        .await
        .map_err(|_| AppError::Internal("account change failed".to_string()))?
}

pub async fn list_users(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let users: Vec<UserRsp> = state.accounts.list()?.into_iter().map(Into::into).collect();
    Ok(Json(ApiResponse::ok(users)))
}

pub async fn create_user(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
    Json(req): Json<CreateUserReq>,
) -> Result<impl IntoResponse> {
    let role = parse_role(&req.role)?;
    let accounts = state.accounts.clone();
    let username = req.username.clone();
    blocking(move || accounts.create_user(&req.username, &req.password, role)).await?;
    audit::account_changed(&session.username, "created", &username);
    Ok(Json(ApiResponse::<()>::ok_empty()))
}

pub async fn set_role(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
    Path(username): Path<String>,
    Json(req): Json<SetRoleReq>,
) -> Result<impl IntoResponse> {
    let role = parse_role(&req.role)?;
    let accounts = state.accounts.clone();
    let target = username.clone();
    blocking(move || accounts.set_role(&target, role)).await?;
    // Sessions carry the role they logged in with, and ending them closes the console, the
    // streams and the terminal along with them.
    state.sessions.revoke_user(&username).await;
    audit::account_changed(&session.username, "role changed", &username);
    Ok(Json(ApiResponse::<()>::ok_empty()))
}

pub async fn delete_user(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
    Path(username): Path<String>,
) -> Result<impl IntoResponse> {
    if username == session.username {
        return Err(AppError::Conflict(
            "you cannot delete your own account".to_string(),
        ));
    }
    let accounts = state.accounts.clone();
    let target = username.clone();
    blocking(move || accounts.delete_user(&target)).await?;
    state.sessions.revoke_user(&username).await;
    audit::account_changed(&session.username, "deleted", &username);
    Ok(Json(ApiResponse::<()>::ok_empty()))
}

/// Sets another account's password after the administrator re-enters their own. It never touches the root password, which
/// belongs to the account that changes it for itself.
pub async fn reset_password(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
    Path(username): Path<String>,
    client: ClientInfo,
    Json(req): Json<ResetPasswordReq>,
) -> Result<impl IntoResponse> {
    // A stolen session alone must not be able to take over another account.
    verify_password_limited(
        &state,
        &client.source_ip(),
        &session.username,
        &req.admin_password,
    )
    .await?;
    if req.password.len() > MAX_PASSWORD_BYTES {
        return Err(AppError::BadRequest("password too long".to_string()));
    }
    let accounts = state.accounts.clone();
    let target = username.clone();
    blocking(move || accounts.set_password(&target, &req.password)).await?;
    state.sessions.revoke_user(&username).await;
    audit::account_changed(&session.username, "password reset", &username);
    Ok(Json(ApiResponse::<()>::ok_empty()))
}
