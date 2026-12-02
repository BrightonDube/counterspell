//! HTTP handlers for the public catalogue (problem-catalogue C30 and C31).

use axum::{
    extract::{Path, Query, State},
    http::HeaderMap,
    Json,
};
use serde::Deserialize;

use super::{
    dto::{ProblemDetail, ProblemListResponse},
    read::{self, ProblemFilter},
};
use crate::{error::ApiError, AppState};

/// `GET /api/problems/{slug}`. Unknown and unpublished slugs get the same `404` body (CAT-A6).
///
/// # Errors
///
/// Returns `404 not_found` for an unknown or unpublished slug, and `500` when a query fails.
pub async fn get_problem(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<Json<ProblemDetail>, ApiError> {
    read::published_detail(&state.pool, &slug, &state.languages)
        .await
        .map_err(ApiError::internal)?
        .map(Json)
        .ok_or_else(|| ApiError::not_found("The problem was not found."))
}

/// The query string of `GET /api/problems`. Unknown keys are ignored.
#[derive(Debug, Default, Deserialize)]
pub struct ListQuery {
    /// A track slug.
    pub track: Option<String>,
    /// A concept slug.
    pub concept: Option<String>,
    /// `easy`, `medium` or `hard`.
    pub difficulty: Option<String>,
}

/// `GET /api/problems`. Anonymous callers get the list with `status: null`. A signed-in caller also
/// gets their own progress on each problem.
///
/// # Errors
///
/// Returns `400 invalid_filter` for a malformed filter, and `500` when the database query fails.
pub async fn list_problems(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<ListQuery>,
) -> Result<Json<ProblemListResponse>, ApiError> {
    let filter = ProblemFilter::parse(
        query.track.as_deref(),
        query.concept.as_deref(),
        query.difficulty.as_deref(),
    )?;
    let viewer = state
        .user_resolver
        .resolve(&headers)
        .await
        .map(counterspell_common::ids::UserId::as_uuid);
    let problems = read::list_problems(&state.pool, viewer, &filter)
        .await
        .map_err(ApiError::internal)?;
    let total_published = read::count_published(&state.pool)
        .await
        .map_err(ApiError::internal)?;
    Ok(Json(ProblemListResponse {
        problems,
        total_published,
    }))
}
