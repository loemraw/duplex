# The dataset

Everything duplex keeps is in one directory.

- `duplex.db` in that directory is a SQLite database, and any SQLite tool can read it.
- Every table and column is described in its own definition.
  - The `sqlite3` shell shows the definitions with `.schema`.
  - They are written in [`src/duplex/dataset/schema.sql`](src/duplex/dataset/schema.sql).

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
