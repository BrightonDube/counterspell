-- Grants for the break room tables. Split out of 20261201120000_breakroom.sql
-- because that migration was already applied in a dev database, and editing an
-- applied migration breaks its checksum.
-- The restricted API role can read puzzles and store scores. Puzzle imports are operator-only.
GRANT SELECT ON puzzles, game_scores TO counterspell_server;
GRANT INSERT ON game_scores TO counterspell_server;
GRANT USAGE ON SEQUENCE game_scores_id_seq TO counterspell_server;
