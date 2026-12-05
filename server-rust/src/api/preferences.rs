//! The signed-in account's display preferences.

use axum::{Extension, Json, extract::State, response::IntoResponse};

use crate::{
    AppError, Result, auth::preferences::Preferences, error::ApiResponse,
    http::middleware::CurrentSession, state::AppState,
};

pub async fn get_preferences(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
) -> Result<impl IntoResponse> {
    let accounts = state.accounts.clone();
    let preferences = tokio::task::spawn_blocking(move || accounts.preferences(&session.username))
        .await
        .map_err(|_| AppError::Internal("preferences failed".to_string()))??;
    Ok(Json(ApiResponse::ok(preferences)))
}

pub async fn set_preferences(
    State(state): State<AppState>,
    Extension(CurrentSession(session)): Extension<CurrentSession>,
    Json(preferences): Json<Preferences>,
) -> Result<impl IntoResponse> {
    let accounts = state.accounts.clone();
    tokio::task::spawn_blocking(move || accounts.set_preferences(&session.username, preferences))
        .await
        .map_err(|_| AppError::Internal("preferences failed".to_string()))??;
    Ok(Json(ApiResponse::<()>::ok_empty()))
}
