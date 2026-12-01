-- Submission history pages order by (created_at DESC, id DESC) for deterministic keyset pagination.
-- Include the id tie-breaker in the owner/created index so equal timestamps do not require a sort.
DROP INDEX IF EXISTS submissions_user_created_idx;
CREATE INDEX submissions_user_created_idx
    ON submissions (user_id, created_at DESC, id DESC);
