# The dataset

Everything duplex keeps is in one directory.

- `duplex.db` in that directory is a SQLite database, and any SQLite tool can read it.
- Every table and column is described in its own definition.
  - The `sqlite3` shell shows the definitions with `.schema`.
  - They are written in [`src/duplex/dataset/schema.sql`](src/duplex/dataset/schema.sql).
- `files` in that directory holds content too large for a row, each piece as a file of its own.

## Patches

- Whatever changes the dataset adds one row to `patch`.
  - The row says when the patch was made and by whom: the user, a connector or a model.
  - Everything one step changes belongs to one patch.
  - A step that changes nothing adds no patch.
- Patches are numbered in the order they were made.
  - A patch is never dated earlier than the one before it.

## History

Every table other than `patch` keeps its history in the same way.

- A row is written once and its values never change.
  - `since` is the patch that wrote the row.
  - `until` is the patch that replaced or removed it, and is empty while the row is current.
- A change writes a new row and sets `until` on the row it replaces.
- A removal sets `until` and writes no new row.
- A table's primary key is the columns that identify what a row describes, followed by
  `since`.
  - At most one row for each is current.
- A table's definition adds `since`, `until` and that primary key to its own columns.
  - Nothing more is needed in the definition: duplex adds the index and the triggers that
    guard the table when it creates the database.
- The database guards all of this itself, so a mistaken write is refused whichever tool
  makes it.
  - It refuses to delete a row, to change a row's values or to write one row over another.
  - It refuses to write under any patch but the newest.
  - It refuses to change, replace or delete a patch.

## Reading

- The dataset as it stands is the current rows.
  - `SELECT * FROM <table> WHERE until IS NULL`
- A snapshot is the rows that were current once patch `N` was made.
  - `SELECT * FROM <table> WHERE since <= N AND (until IS NULL OR until > N)`
- The snapshot at a point in time is the one at the last patch made by then.
  - `SELECT max(id) FROM patch WHERE at <= '2026-11-28T12:00:00.000Z'`
- What patch `N` changed is read from the same two columns.
  - Rows with `until = N` are what was there before.
  - Rows with `since = N` are what it wrote.
- The earlier states of anything are the rows with its key, in order of `since`.
  - Each names the patch that wrote it.

## Entries

- Each entry a source reports is one row in `entry`.
  - The row says which source and account the entry came from, and what the source calls it.
  - It gives the entry type, and names the file that holds the entry's original form.
- The source, the account and what the source calls an entry together identify it.
  - Reported again, it stays the one entry.
  - duplex refuses a report that gives it another original form or entry type.
- An entry's row is written once, and the database refuses to change or remove it.
- The patch that wrote the row says when the entry was taken in.
  - `SELECT entry.*, patch.at FROM entry JOIN patch ON patch.id = entry.since`

## Mail

- The original form of a mail entry is the whole message, headers and body.
- The fields its connector read from it are one row in `mail`.
  - The row says which version of the mail entry type they were read under.
  - A field is empty when the message does not state it, or states it in a way that cannot be
    read.
- `sent` is the time the message itself states.
  - It is read from a date that gives its zone as hours and minutes from UTC, or names UTC.
  - When the entry was taken in is its patch's time.

## Files

- Content too large for a row is kept as a file under `files`.
  - A mail message's original form and an attachment are examples.
- A file is named after its content.
  - The name is the SHA-256 of the content, as 64 hexadecimal digits in lower case.
  - The file is at `files/<the first two digits of the name>/<the name>`.
  - `shasum -a 256` on a file prints its name, which shows the file is whole.
- The same content is kept once, however many times it comes in.
- A kept file never changes.
  - It appears under its name only when all of it is written.
  - Until then its name ends in `.part`.
  - A `.part` file found while duplex is stopped was cut short, and can be deleted.
- A row refers to a file by its name.
  - The file is kept before the patch that writes the row, so a row never names a file that
    is missing.
  - A file that no row names belongs to a step that is still under way or that failed.
