//! PostgreSQL read for the caller's bounded submission history.

use counterspell_common::ids::UserId;
use sqlx::PgPool;
use time::{format_description::well_known::Rfc3339, OffsetDateTime};
use uuid::Uuid;

use crate::dashboard::types::{Difficulty, ProblemSummary};

use super::types::{SubmissionHistoryItem, SubmissionHistoryResponse};

const HISTORY_SQL: &str = r#"
SELECT s.id, s.problem_slug, p.slug, p.title, p.difficulty::text AS difficulty,
       s.lang, s.mode, s.status, s.verdict, s.passed, s.total, s.score,
       to_char(s.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_text,
       to_char(s.finished_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS finished_text,
       s.created_at
FROM submissions s
LEFT JOIN problems p ON p.slug = s.problem_slug
WHERE s.user_id = $1
  AND ($2::timestamptz IS NULL OR (s.created_at, s.id) < ($2::timestamptz, $3::uuid))
  AND ($5::text IS NULL OR s.problem_slug = $5::text)
ORDER BY s.created_at DESC, s.id DESC
LIMIT $4
"#;

/// A validated pagination cursor. The timestamp/id pair is never a user selector.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct HistoryCursor {
    created_at: OffsetDateTime,
    id: Uuid,
}

impl HistoryCursor {
    /// Parses the server-generated opaque cursor text, returning `None` when it is malformed.
    #[must_use]
    pub fn parse(value: &str) -> Option<Self> {
        let (created, id) = value.split_once('|')?;
        let created_at = OffsetDateTime::parse(created, &Rfc3339).ok()?;
        let id = Uuid::parse_str(id).ok()?;
        Some(Self { created_at, id })
    }

    fn render(self) -> String {
        let created = self
            .created_at
            .format(&Rfc3339)
            .unwrap_or_else(|_| "1970-01-01T00:00:00Z".to_owned());
        format!("{created}|{}", self.id)
    }
}

type HistoryRow = (
    Uuid,
    String,
    Option<String>,
    Option<String>,
    Option<String>,
    String,
    String,
    String,
    Option<String>,
    Option<i32>,
    Option<i32>,
    Option<i32>,
    String,
    Option<String>,
    OffsetDateTime,
);

/// Reads one page, fetching one extra row only to learn whether another page exists.
///
/// # Errors
/// Returns `SQLx` errors for database failures or impossible database values.
pub async fn read_submission_history(
    pool: &PgPool,
    owner: UserId,
    limit: i64,
    before: Option<HistoryCursor>,
) -> Result<SubmissionHistoryResponse, sqlx::Error> {
    read_submission_history_for_problem(pool, owner, limit, before, None).await
}

/// Reads one page like [`read_submission_history`], optionally only for one catalogue problem slug.
/// The owner predicate always applies first, so a slug filter can never show another user's rows.
///
/// # Errors
/// Returns `SQLx` errors for database failures or impossible database values.
pub async fn read_submission_history_for_problem(
    pool: &PgPool,
    owner: UserId,
    limit: i64,
    before: Option<HistoryCursor>,
    problem: Option<&str>,
) -> Result<SubmissionHistoryResponse, sqlx::Error> {
    let rows: Vec<HistoryRow> = sqlx::query_as(HISTORY_SQL)
        .bind(owner.as_uuid())
        .bind(before.map(|cursor| cursor.created_at))
        .bind(before.map(|cursor| cursor.id))
        .bind(limit + 1)
        .bind(problem)
        .fetch_all(pool)
        .await?;
    let page_len = usize::try_from(limit).unwrap_or(50);
    let has_next = rows.len() > page_len;
    let mut rows = rows;
    rows.truncate(page_len);
    let next_cursor = if has_next {
        rows.last().map(|row| {
            HistoryCursor {
                created_at: row.14,
                id: row.0,
            }
            .render()
        })
    } else {
        None
    };
    let items = rows
        .into_iter()
        .map(map_row)
        .collect::<Result<Vec<_>, sqlx::Error>>()?;
    Ok(SubmissionHistoryResponse { items, next_cursor })
}

fn map_row(row: HistoryRow) -> Result<SubmissionHistoryItem, sqlx::Error> {
    let problem = match (row.2, row.3, row.4) {
        (Some(slug), Some(title), Some(difficulty)) => {
            let difficulty = match difficulty.as_str() {
                "easy" => Difficulty::Easy,
                "medium" => Difficulty::Medium,
                "hard" => Difficulty::Hard,
                unknown => {
                    return Err(sqlx::Error::Decode(Box::new(std::io::Error::new(
                        std::io::ErrorKind::InvalidData,
                        format!("unknown difficulty {unknown}"),
                    ))));
                }
            };
            Some(ProblemSummary {
                slug,
                title,
                difficulty,
            })
        }
        (None, None, None) => None,
        _ => {
            return Err(sqlx::Error::Decode(Box::new(std::io::Error::new(
                std::io::ErrorKind::InvalidData,
                "partial problem catalogue metadata",
            ))));
        }
    };
    Ok(SubmissionHistoryItem {
        id: row.0,
        problem_slug: row.1,
        problem,
        lang: row.5,
        mode: row.6,
        status: row.7,
        verdict: row.8,
        passed: row.9,
        total: row.10,
        score: row.11,
        created_at: row.12,
        finished_at: row.13,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cursor_round_trips_and_rejects_malformed_text() {
        let cursor = HistoryCursor {
            created_at: OffsetDateTime::parse("2026-11-26T08:00:00Z", &Rfc3339).expect("time"),
            id: Uuid::parse_str("00000000-0000-0000-0000-00000000abcd").expect("uuid"),
        };
        assert_eq!(HistoryCursor::parse(&cursor.render()), Some(cursor));
        assert!(HistoryCursor::parse("not-a-cursor").is_none());
    }
}
