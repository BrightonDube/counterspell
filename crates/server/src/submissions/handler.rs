//! `GET /api/submissions`: bounded authenticated run/submission history.

use axum::{
    extract::{rejection::QueryRejection, Query, State},
    http::StatusCode,
    Json,
};
use serde::Deserialize;

use super::{
    query::{read_submission_history, HistoryCursor},
    types::SubmissionHistoryResponse,
};
use crate::{error::ApiError, seams::CurrentUser, AppState};

const DEFAULT_LIMIT: i64 = 25;
const MAX_LIMIT: i64 = 50;

/// Query parameters accepted by the submission-history endpoint.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct HistoryParams {
    limit: Option<String>,
    before: Option<String>,
}

/// Returns the caller's history, newest first. There is deliberately no user selector.
///
/// # Errors
/// Returns `401 unauthenticated`, `400 invalid_request`, or `503 submissions_unavailable`.
pub async fn get_submissions(
    State(state): State<AppState>,
    CurrentUser(owner): CurrentUser,
    query: Result<Query<HistoryParams>, QueryRejection>,
) -> Result<Json<SubmissionHistoryResponse>, ApiError> {
    let Query(query) = query.map_err(|_| {
        ApiError::bad_request(
            "invalid_request",
            "Use only limit and before query parameters, each at most once.",
        )
    })?;
    let limit = parse_limit(query.limit.as_deref())?;
    let before = match query.before.as_deref() {
        None => None,
        Some(value) => Some(HistoryCursor::parse(value).ok_or_else(|| {
            ApiError::bad_request("invalid_request", "before is not a valid cursor.")
        })?),
    };
    let response = read_submission_history(&state.pool, owner, limit, before)
        .await
        .map_err(|error| {
            tracing::error!(error = %error, "submission history read failed");
            ApiError::new(
                StatusCode::SERVICE_UNAVAILABLE,
                "submissions_unavailable",
                "Your submission history is unavailable right now. Try again in a moment.",
            )
        })?;
    Ok(Json(response))
}

fn parse_limit(value: Option<&str>) -> Result<i64, ApiError> {
    let Some(value) = value else {
        return Ok(DEFAULT_LIMIT);
    };
    let parsed = value.parse::<i64>().map_err(|_| {
        ApiError::bad_request("invalid_request", "limit must be an integer from 1 to 50.")
    })?;
    if !(1..=MAX_LIMIT).contains(&parsed) {
        return Err(ApiError::bad_request(
            "invalid_request",
            "limit must be an integer from 1 to 50.",
        ));
    }
    Ok(parsed)
}
