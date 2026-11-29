"""The dataset: one SQLite database that changes only through patches.

DATASET.md says how its tables keep history and how to read them.
"""

import sqlite3
from collections.abc import Callable, Iterable, Iterator
from contextlib import closing, contextmanager, suppress
from dataclasses import dataclass
from datetime import UTC, datetime
from importlib import resources
from pathlib import Path
from typing import Literal

from duplex.dataset.files import Files

type Value = str | int | float | bytes | None

SCHEMA = resources.files(__package__).joinpath("schema.sql").read_text(encoding="utf-8")

_LOST = "the patch is lost: its transaction was rolled back"


class DifferentSchema(Exception):
    """The directory holds a dataset made with a different schema."""


@dataclass(frozen=True)
class By:
    """Who makes a patch: the user, a connector or a model."""

    kind: Literal["user", "connector", "model"]
    name: str | None = None

    def __post_init__(self) -> None:
        if (self.kind == "user") != (self.name is None):
            raise ValueError("a connector or a model has a name, and the user has none")

    @classmethod
    def user(cls) -> By:
        return cls("user")

    @classmethod
    def connector(cls, name: str) -> By:
        return cls("connector", name)

    @classmethod
    def model(cls, name: str) -> By:
        return cls("model", name)


class Dataset:
    """The dataset kept in one directory."""

    files: Files
    """The files kept beside the database."""

    def __init__(
        self,
        directory: Path,
        *,
        schema: str = SCHEMA,
        now: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        """Opens the dataset in a directory, and creates it with the schema if there is none."""
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / "duplex.db"
        self.files = Files(directory)
        with closing(sqlite3.connect(":memory:")) as scratch:
            _create(scratch, schema)
            expected = _definitions(scratch)
        self._now = now
        self._tables: dict[str, _Table] = {}
        self._open: Patch | None = None
        self._connection = sqlite3.connect(path, autocommit=True)
        try:
            self._connection.row_factory = sqlite3.Row
            self._connection.execute("PRAGMA journal_mode = WAL")
            self._connection.execute("PRAGMA foreign_keys = ON")
            if self._is_empty():
                self._connection.execute("BEGIN IMMEDIATE")
                if self._is_empty():
                    _create(self._connection, schema)
                self._connection.execute("COMMIT")
            if _definitions(self._connection) != expected:
                raise DifferentSchema(f"{path} was made with a different schema")
        except BaseException:
            if self._connection.in_transaction:
                self._connection.execute("ROLLBACK")
            self._connection.close()
            raise

    def close(self) -> None:
        self._connection.close()

    @contextmanager
    def patch(self, by: By) -> Iterator[Patch]:
        """Records every change made in the block as one patch, or none if the block fails."""
        self._connection.execute("BEGIN IMMEDIATE")
        patch = Patch(self, by)
        self._open = patch
        try:
            yield patch
            if patch._lost or not self._connection.in_transaction:
                raise RuntimeError(_LOST)
            self._connection.execute("COMMIT")
        except BaseException:
            if self._connection.in_transaction:
                self._connection.execute("ROLLBACK")
            patch.id = None
            raise
        finally:
            patch._made = True
            self._open = None

    def snapshot(self, at: int | datetime | None = None) -> Snapshot:
        """The dataset as it stood at a patch, at a point in time, or now if `at` is left out.

        A patch whose block is still open is not made yet, and no snapshot includes it.
        """
        unmade = self._open.id if self._open is not None else None
        newest = self._connection.execute(
            "SELECT coalesce(max(id), 0) FROM patch WHERE id IS NOT ?", (unmade,)
        ).fetchone()[0]
        if at is None:
            return Snapshot(self, newest)
        if isinstance(at, datetime):
            patch = self._connection.execute(
                "SELECT coalesce(max(id), 0) FROM patch WHERE at <= ? AND id IS NOT ?",
                (timestamp(at), unmade),
            ).fetchone()[0]
            return Snapshot(self, patch)
        if not 0 <= at <= newest:
            raise ValueError(f"there is no patch {at}")
        return Snapshot(self, at)

    def _is_empty(self) -> bool:
        count: int = self._connection.execute("SELECT count(*) FROM sqlite_master").fetchone()[0]
        return count == 0

    def _table(self, name: str) -> _Table:
        if name not in self._tables:
            table = _read_table(self._connection, name)
            if table is None:
                raise ValueError(f"{name} is not a table that keeps history")
            self._tables[name] = table
        return self._tables[name]


class Patch:
    """The changes one block makes to the dataset, recorded as one patch."""

    id: int | None
    """The patch's number, from its first change on."""

    def __init__(self, dataset: Dataset, by: By) -> None:
        self.id = None
        self._dataset = dataset
        self._by = by
        self._made = False
        self._lost = False

    def put(self, table: str, **row: Value) -> None:
        """States the whole row for one thing; a column left out is empty."""
        facts = self._table(table)
        if extra := row.keys() - set(facts.data):
            raise ValueError(f"{table}: {_names(sorted(extra))} cannot be put")
        if missing := [column for column in facts.key if column not in row]:
            raise ValueError(f"{table}: a put needs {_names(missing)}")
        key = {column: row[column] for column in facts.key}
        values = [row.get(column) for column in facts.data]
        current = self._current(facts, key, values)
        if current is not None and current["same"]:
            return
        with self._whole():
            self._replace(facts, key, current)
            columns = [*facts.data, "since"]
            self._dataset._connection.execute(
                f"INSERT INTO {_quote(table)} ({_names(map(_quote, columns))})"
                f" VALUES ({_names('?' * len(columns))})",
                [*values, self.id],
            )

    def add(self, table: str, **row: Value) -> int:
        """Puts the row for a new thing, and returns the number the thing is given.

        The table's key is one INTEGER column, and the new thing takes the next number in it.
        """
        facts = self._table(table)
        if not facts.numbered:
            raise ValueError(
                f"{table}: a new thing is numbered only by a key of one INTEGER column"
            )
        (key,) = facts.key
        if key in row:
            raise ValueError(f"{table}: a new thing is given its {key}")
        number: int = self._dataset._connection.execute(
            f"SELECT coalesce(max({_quote(key)}), 0) + 1 FROM {_quote(table)}"
        ).fetchone()[0]
        self.put(table, **{key: number}, **row)
        return number

    def remove(self, table: str, **key: Value) -> None:
        """Ends the current row for one thing, if there is one."""
        facts = self._table(table)
        if key.keys() != set(facts.key):
            raise ValueError(f"{table}: a removal names exactly {_names(facts.key)}")
        current = self._current(facts, key)
        if current is not None:
            with self._whole():
                self._replace(facts, key, current)

    def rows(self, table: str, **where: Value) -> list[sqlite3.Row]:
        """The current rows of a table that have the given column values, in order of their key.

        They include what the patch has changed so far.
        """
        self._table(table)
        return _rows(self._dataset, table, where, "until IS NULL")

    def _table(self, name: str) -> _Table:
        if self._made:
            raise RuntimeError("the patch is already made")
        if self._lost or not self._dataset._connection.in_transaction:
            raise RuntimeError(_LOST)
        return self._dataset._table(name)

    def _current(
        self, table: _Table, key: dict[str, Value], values: list[Value] | None = None
    ) -> sqlite3.Row | None:
        """Finds the current row for a key, and whether it already holds the values, if given.

        The values are compared as stored, whatever a column's collation.
        """
        exact = " AND ".join(f"{_quote(column)} IS ? COLLATE BINARY" for column in table.data)
        same = "" if values is None else f", {exact} AS same"
        current: sqlite3.Row | None = self._dataset._connection.execute(
            f"SELECT since{same} FROM {_quote(table.name)}"
            f" WHERE {_matching(table.key)} AND until IS NULL",
            [*(values or []), *(key[column] for column in table.key)],
        ).fetchone()
        return current

    @contextmanager
    def _whole(self) -> Iterator[None]:
        """Undoes every write made in the block if the block fails.

        The patch is lost when the writes cannot be undone on their own: SQLite has rolled
        back the whole transaction, or undoing them fails as well.
        """
        connection = self._dataset._connection
        before = self.id
        connection.execute("SAVEPOINT change")
        try:
            yield
            connection.execute("RELEASE change")
        except BaseException:
            try:
                connection.execute("ROLLBACK TO change")
                connection.execute("RELEASE change")
                self.id = before
            except sqlite3.Error:
                self._lost = True
                self.id = None
                with suppress(sqlite3.Error):  # the block rolls back again as it ends
                    if connection.in_transaction:
                        connection.execute("ROLLBACK")
            raise

    def _replace(self, table: _Table, key: dict[str, Value], current: sqlite3.Row | None) -> None:
        """Records the patch, and sets until on the current row if there is one."""
        if current is not None and current["since"] == self.id:
            raise ValueError(f"{table.name}: a patch changes a row once")
        patch = self._record()
        if current is not None:
            self._dataset._connection.execute(
                f"UPDATE {_quote(table.name)} SET until = ?"
                f" WHERE {_matching(table.key)} AND until IS NULL",
                [patch, *(key[column] for column in table.key)],
            )

    def _record(self) -> int:
        """Writes the patch row at the first change, and returns the patch's number."""
        if self.id is not None:
            return self.id
        connection = self._dataset._connection
        at = timestamp(self._dataset._now())
        newest = connection.execute("SELECT at FROM patch ORDER BY id DESC LIMIT 1").fetchone()
        if newest is not None and newest["at"] > at:
            at = newest["at"]
        patch: int = connection.execute(
            "INSERT INTO patch (at, by_kind, by_name) VALUES (?, ?, ?) RETURNING id",
            (at, self._by.kind, self._by.name),
        ).fetchone()[0]
        self.id = patch
        return patch


class Snapshot:
    """The rows that were current once one patch was made."""

    patch: int
    """The patch the snapshot stands at; 0 is before any patch."""

    def __init__(self, dataset: Dataset, patch: int) -> None:
        self.patch = patch
        self._dataset = dataset

    def rows(self, table: str, **where: Value) -> list[sqlite3.Row]:
        """The rows of a table that have the given column values, in order of their key."""
        return _rows(
            self._dataset,
            table,
            where,
            "since <= ? AND (until IS NULL OR until > ?)",
            self.patch,
            self.patch,
        )


def _rows(
    dataset: Dataset, table: str, where: dict[str, Value], standing: str, *parameters: Value
) -> list[sqlite3.Row]:
    """The rows of a table that meet a condition on since and until and have the column values."""
    facts = dataset._table(table)
    if extra := where.keys() - set(facts.data):
        raise ValueError(f"{table}: rows cannot be found by {_names(sorted(extra))}")
    conditions = [standing, *(f"{_quote(column)} IS ?" for column in where)]
    return dataset._connection.execute(
        f"SELECT * FROM {_quote(table)} WHERE {' AND '.join(conditions)}"
        f" ORDER BY {_names(map(_quote, facts.key))}",
        [*parameters, *where.values()],
    ).fetchall()


@dataclass(frozen=True)
class _Table:
    """A table that keeps history."""

    name: str
    key: tuple[str, ...]
    """The columns that identify what a row describes."""
    data: tuple[str, ...]
    """Every column but since and until, the key included."""
    numbered: bool
    """Whether the key is one INTEGER column, so that a new thing can be given a number."""


def _create(connection: sqlite3.Connection, schema: str) -> None:
    """Runs the schema, then adds the guards to every table but patch."""
    connection.executescript(schema)
    names = connection.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table'"
        " AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name != 'patch'"
    ).fetchall()
    for (name,) in names:
        table = _read_table(connection, name)
        if table is None:
            raise ValueError(
                f"{name}: every table but patch keeps history,"
                " with a NOT NULL primary key that ends with since"
            )
        for statement in _guards(table):
            connection.execute(statement)


def _definitions(connection: sqlite3.Connection) -> list[tuple[str, ...]]:
    """The definitions stored in a database, leaving out those SQLite makes itself."""
    rows = connection.execute(
        "SELECT type, name, tbl_name, sql FROM sqlite_master"
        " WHERE name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type, name"
    )
    return [tuple(row) for row in rows]


def _read_table(connection: sqlite3.Connection, name: str) -> _Table | None:
    """Reads a table's columns. Returns None if the table does not keep history."""
    columns = connection.execute(
        'SELECT name, pk, "notnull", type FROM pragma_table_info(?) ORDER BY cid', (name,)
    ).fetchall()
    names = [column for column, _, _, _ in columns]
    primary = sorted((column for column in columns if column[1]), key=lambda column: column[1])
    key = [column for column, _, _, _ in primary]
    if "since" not in names or "until" not in names or len(key) < 2 or key[-1] != "since":
        return None
    if not all(notnull for _, _, notnull, _ in primary):
        return None
    data = tuple(column for column in names if column not in ("since", "until"))
    numbered = len(key) == 2 and primary[0][3].upper() == "INTEGER"
    return _Table(name, tuple(key[:-1]), data, numbered)


def _guards(table: _Table) -> list[str]:
    """The index and triggers through which the database guards a table's history.

    The triggers fire before SQLite resolves a conflict, so they also hold against REPLACE,
    which deletes rows without firing delete triggers.
    """
    on = _quote(table.name)
    key = _names(map(_quote, table.key))
    same_key = " AND ".join(f"{_quote(column)} IS NEW.{_quote(column)}" for column in table.key)
    changed = " OR ".join(
        f"NEW.{_quote(column)} IS NOT OLD.{_quote(column)} COLLATE BINARY"
        for column in [*table.data, "since"]
    )
    newest = "(SELECT max(id) FROM patch)"

    def name(suffix: str) -> str:
        return _quote(f"{table.name}_{suffix}")

    def refuse(reason: str) -> str:
        message = f"{table.name}: {reason}".replace("'", "''")
        return f"BEGIN\n    SELECT RAISE(ABORT, '{message}');\nEND"

    return [
        f"CREATE UNIQUE INDEX {name('now')} ON {on} ({key}) WHERE until IS NULL",
        f"CREATE TRIGGER {name('written_by_newest_patch')} BEFORE INSERT ON {on}\n"
        f"WHEN NEW.until IS NOT NULL OR NEW.since IS NOT {newest}\n"
        + refuse("a row is written by the newest patch"),
        f"CREATE TRIGGER {name('never_written_over')} BEFORE INSERT ON {on}\n"
        f"WHEN EXISTS (SELECT 1 FROM {on} WHERE {same_key}"
        " AND (until IS NULL OR since IS NEW.since))\n"
        + refuse("a row is never written over another"),
        f"CREATE TRIGGER {name('never_rewritten')} BEFORE UPDATE ON {on}\n"
        f"WHEN OLD.until IS NOT NULL OR NEW.until IS NOT {newest} OR {changed}\n"
        + refuse("a row changes only when the newest patch replaces it, once"),
        f"CREATE TRIGGER {name('never_deleted')} BEFORE DELETE ON {on}\n"
        + refuse("a row is never deleted"),
    ]


def _quote(name: str) -> str:
    return '"' + name.replace('"', '""') + '"'


def _names(names: Iterable[str]) -> str:
    return ", ".join(names)


def _matching(columns: Iterable[str]) -> str:
    """An SQL condition that compares each column with a parameter, using IS."""
    return " AND ".join(f"{_quote(column)} IS ?" for column in columns)


def timestamp(moment: datetime) -> str:
    """Writes a moment the way the dataset keeps one: in UTC, as 2026-11-28T19:21:03.123Z."""
    utc = moment.astimezone(UTC).replace(tzinfo=None)
    return utc.isoformat(timespec="milliseconds") + "Z"
