//! Response types for `GET /api/submissions`.

use serde::Serialize;
use uuid::Uuid;

use crate::dashboard::types::ProblemSummary;

/// One display-safe row in the caller's run/submission history.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SubmissionHistoryItem {
    /// The run/submission identifier.
    pub id: Uuid,
    /// The problem identifier recorded on the row itself. This remains truthful even when the
    /// problem is a legacy row missing from the catalogue tables.
    pub problem_slug: String,
    /// Catalogue metadata when it exists. `null` means the database does not know the title or
    /// difficulty; it never means they should be guessed.
    pub problem: Option<ProblemSummary>,
    /// The source language name, never the source itself.
    pub lang: String,
    /// `run` or `submit`.
    pub mode: String,
    /// The lifecycle status.
    pub status: String,
    /// The judged verdict when the row is complete.
    pub verdict: Option<String>,
    /// Passed test count when judged.
    pub passed: Option<i32>,
    /// Total test count when judged.
    pub total: Option<i32>,
    /// Score when judged.
    pub score: Option<i32>,
    /// UTC RFC 3339 creation time.
    pub created_at: String,
    /// UTC RFC 3339 finish time for terminal rows.
    pub finished_at: Option<String>,
}

/// One page of the caller's run/submission history.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SubmissionHistoryResponse {
    /// Display-safe rows in newest-first order.
    pub items: Vec<SubmissionHistoryItem>,
    /// Pass this value as `before` for the next page. `null` means the end.
    pub next_cursor: Option<String>,
}
