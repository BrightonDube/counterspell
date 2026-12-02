//! `GET /api/submissions`: bounded authenticated run/submission history.

use axum::{
    extract::{rejection::QueryRejection, Query, State},
    http::StatusCode,
    Json,
};
use serde::Deserialize;

use super::{
    query::{read_submission_history_for_problem, HistoryCursor},
    types::SubmissionHistoryResponse,
};
use crate::{catalogue::read::is_catalogue_slug, error::ApiError, seams::CurrentUser, AppState};

const DEFAULT_LIMIT: i64 = 25;
const MAX_LIMIT: i64 = 50;

/// Query parameters accepted by the submission-history endpoint.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct HistoryParams {
    limit: Option<String>,
    before: Option<String>,
    problem: Option<String>,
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
            "Use only limit, before and problem query parameters, each at most once.",
        )
    })?;
    let limit = parse_limit(query.limit.as_deref())?;
    let before = match query.before.as_deref() {
        None => None,
        Some(value) => Some(HistoryCursor::parse(value).ok_or_else(|| {
            ApiError::bad_request("invalid_request", "before is not a valid cursor.")
        })?),
    };
    let problem = parse_problem(query.problem.as_deref())?;
    let response =
        read_submission_history_for_problem(&state.pool, owner, limit, before, problem.as_deref())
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

/// Checks the optional `problem` filter. A missing value means no filter. A present value must be a catalogue
/// slug, and it is checked before any database read.
fn parse_problem(value: Option<&str>) -> Result<Option<String>, ApiError> {
    match value {
        None => Ok(None),
        Some(slug) if is_catalogue_slug(slug) => Ok(Some(slug.to_owned())),
        Some(_) => Err(ApiError::bad_request(
            "invalid_request",
            "problem must be a catalogue slug.",
        )),
    }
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

#[cfg(test)]
mod tests {
    use super::parse_problem;
    use proptest::prelude::*;

    #[test]
    fn a_missing_problem_is_no_filter() {
        assert_eq!(parse_problem(None).ok(), Some(None));
    }

    #[test]
    fn a_catalogue_slug_is_accepted() {
        assert_eq!(
            parse_problem(Some("two-sum")).ok(),
            Some(Some("two-sum".to_owned()))
        );
    }

    #[test]
    fn a_slug_with_upper_case_or_space_is_refused() {
        assert!(parse_problem(Some("Two-Sum")).is_err());
        assert!(parse_problem(Some("two sum")).is_err());
        assert!(parse_problem(Some("")).is_err());
    }

    proptest! {
        /// Requirement 28.2: only a catalogue slug passes, and anything else is refused with no database read.
        #[test]
        fn only_lower_case_slugs_pass(value in "\\PC{0,50}") {
            let accepted = parse_problem(Some(&value)).is_ok();
            let is_slug = !value.is_empty()
                && value.len() <= 40
                && value.starts_with(|c: char| c.is_ascii_lowercase())
                && value.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-');
            prop_assert_eq!(accepted, is_slug);
        }
    }
}
