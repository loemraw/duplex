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

CREATE TABLE entry (
    -- One thing a source reported. Its row is written once, by the patch that took it in.
    id INTEGER NOT NULL,  -- Numbers entries in the order they were taken in.
    source TEXT NOT NULL,  -- The source it came from.
    account TEXT NOT NULL,  -- The account at that source it came from, by its login.
    known_as TEXT NOT NULL,  -- What the source calls it, which identifies it within its account.
    type TEXT NOT NULL,  -- Its entry type, such as mail.
    original TEXT NOT NULL  -- The file that holds its original form.
        CHECK (length(original) = 64 AND original NOT GLOB '*[^0-9a-f]*'),
    since INTEGER NOT NULL REFERENCES patch (id),  -- The patch that took it in.
    until INTEGER REFERENCES patch (id),  -- Empty: an entry stays as it was taken in.
    PRIMARY KEY (id, since)
) STRICT;

CREATE UNIQUE INDEX entry_known_as ON entry (source, account, known_as);

-- An INSERT OR REPLACE would otherwise delete the entry it clashes with without a word.
CREATE TRIGGER entry_known_as_once BEFORE INSERT ON entry
WHEN EXISTS (
    SELECT 1 FROM entry
    WHERE source = NEW.source AND account = NEW.account AND known_as = NEW.known_as
)
BEGIN
    SELECT RAISE(ABORT, 'entry: the account already has an entry known as this');
END;

-- An entry is a fact: it happened.
CREATE TRIGGER entry_never_changed BEFORE UPDATE ON entry
BEGIN
    SELECT RAISE(ABORT, 'entry: an entry is never changed or removed');
END;

CREATE TABLE mail (
    -- The fields of one mail message, as its connector read them from its original form.
    entry INTEGER NOT NULL,  -- The entry that the message is.
    version INTEGER NOT NULL,  -- The version of the mail entry type they were read under.
    message_id TEXT,  -- The id its sender's system gave it, without the angle brackets around it.
    sent TEXT,  -- When it says it was sent, in UTC, as 2026-11-28T19:21:03.000Z.
    subject TEXT,  -- Its subject.
    since INTEGER NOT NULL REFERENCES patch (id),  -- The patch that wrote them.
    until INTEGER REFERENCES patch (id),  -- The patch that replaced the row. Empty while current.
    PRIMARY KEY (entry, since)
) STRICT;
