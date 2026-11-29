-- The schema of duplex.db. DATASET.md says how its tables keep history and how to read them.
-- A comment inside a definition is stored in the database with it.

CREATE TABLE patch (
    -- One recorded step that changed the dataset.
    id INTEGER PRIMARY KEY CHECK (id > 0),  -- Numbers patches in the order they were made.
    at TEXT NOT NULL,  -- When it was made, in UTC, as 2026-11-28T19:21:03.123Z.
    by_kind TEXT NOT NULL CHECK (by_kind IN ('user', 'connector', 'model')),  -- Who made it.
    by_name TEXT,  -- Which connector or model made it. Empty when the user did.
    CHECK ((by_kind = 'user') = (by_name IS NULL))
) STRICT;

-- An INSERT OR REPLACE would otherwise delete the patch it replaces without a word.
CREATE TRIGGER patch_never_replaced BEFORE INSERT ON patch
WHEN EXISTS (SELECT 1 FROM patch WHERE id = NEW.id)
BEGIN
    SELECT RAISE(ABORT, 'patch: a patch is never rewritten');
END;

CREATE TRIGGER patch_never_rewritten BEFORE UPDATE ON patch
BEGIN
    SELECT RAISE(ABORT, 'patch: a patch is never rewritten');
END;

CREATE TRIGGER patch_never_deleted BEFORE DELETE ON patch
BEGIN
    SELECT RAISE(ABORT, 'patch: a patch is never deleted');
END;
