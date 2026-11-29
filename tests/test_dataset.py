"""Tests of the dataset: patches, the history of its rows, and snapshots."""

import sqlite3
from collections.abc import Callable, Iterator
from contextlib import closing
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pytest

from duplex.dataset import SCHEMA, By, Dataset, DifferentSchema, Patch, Snapshot, Value

NOTE = """
CREATE TABLE note (
    id INTEGER NOT NULL,
    text TEXT,
    since INTEGER NOT NULL REFERENCES patch (id),
    until INTEGER REFERENCES patch (id),
    PRIMARY KEY (id, since)
) STRICT;
"""

LABEL = """
CREATE TABLE label (
    note INTEGER NOT NULL,
    word TEXT NOT NULL,
    weight REAL,
    since INTEGER NOT NULL REFERENCES patch (id),
    until INTEGER REFERENCES patch (id),
    PRIMARY KEY (note, word, since)
) STRICT;
"""

TABLES = NOTE + LABEL

ROLLS_BACK = """
CREATE TRIGGER note_rolls_back BEFORE INSERT ON note WHEN NEW.text = 'roll back'
BEGIN SELECT RAISE(ROLLBACK, 'rolled back'); END;
"""

TONE = """
CREATE TABLE tone (
    id INTEGER NOT NULL,
    name TEXT COLLATE NOCASE,
    since INTEGER NOT NULL REFERENCES patch (id),
    until INTEGER REFERENCES patch (id),
    PRIMARY KEY (id, since)
) STRICT;
"""

WORD = """
CREATE TABLE word (
    spelling TEXT NOT NULL,
    meaning TEXT,
    since INTEGER NOT NULL REFERENCES patch (id),
    until INTEGER REFERENCES patch (id),
    PRIMARY KEY (spelling, since)
) STRICT;
"""

START = datetime(2026, 11, 28, 12, tzinfo=UTC)


class Clock:
    """Tells the time it is set to."""

    def __init__(self) -> None:
        self.time = START

    def __call__(self) -> datetime:
        return self.time


class Failure(Exception):
    """Raised inside a block to make it fail."""


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture
def dataset(tmp_path: Path, clock: Clock) -> Iterator[Dataset]:
    dataset = Dataset(tmp_path, schema=SCHEMA + TABLES, now=clock)
    yield dataset
    dataset.close()


def put(dataset: Dataset, **row: Value) -> None:
    """Makes a patch by the user that puts one note."""
    with dataset.patch(By.user()) as patch:
        patch.put("note", **row)


def notes(snapshot: Snapshot) -> list[tuple[Any, ...]]:
    """The id and text of each note in a snapshot."""
    return [(row["id"], row["text"]) for row in snapshot.rows("note")]


def read(directory: Path, sql: str) -> list[tuple[Any, ...]]:
    """Reads the database in a directory as another tool would."""
    with closing(sqlite3.connect(directory / "duplex.db")) as connection:
        return connection.execute(sql).fetchall()


def test_a_patch_records_who_made_it_and_when(
    tmp_path: Path, dataset: Dataset, clock: Clock
) -> None:
    clock.time = datetime(2026, 11, 28, 20, 21, 3, 123987, tzinfo=timezone(timedelta(hours=1)))
    made: list[int | None] = []
    for by in By.user(), By.connector("mailbox"), By.model("summarizer"):
        with dataset.patch(by) as patch:
            patch.put("note", id=1, text=by.kind)
        made.append(patch.id)
    assert made == [1, 2, 3]
    assert read(tmp_path, "SELECT id, at, by_kind, by_name FROM patch ORDER BY id") == [
        (1, "2026-11-28T19:21:03.123Z", "user", None),
        (2, "2026-11-28T19:21:03.123Z", "connector", "mailbox"),
        (3, "2026-11-28T19:21:03.123Z", "model", "summarizer"),
    ]


def test_by_refuses_a_named_user_and_an_unnamed_connector_or_model() -> None:
    with pytest.raises(ValueError):
        By("user", "someone")
    with pytest.raises(ValueError):
        By("connector")
    with pytest.raises(ValueError):
        By("model")


def test_everything_one_block_changes_belongs_to_one_patch(
    tmp_path: Path, dataset: Dataset
) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="first")
        patch.put("note", id=2, text="second")
    assert patch.id == 1
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]
    assert read(tmp_path, "SELECT id, since FROM note ORDER BY id") == [(1, 1), (2, 1)]


def test_a_block_that_changes_nothing_records_no_patch(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as empty:
        pass
    with dataset.patch(By.user()) as same:
        same.put("note", id=1, text="first")
    assert empty.id is None
    assert same.id is None
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]


def test_a_value_that_sqlite_stores_the_same_counts_as_the_same(
    tmp_path: Path, dataset: Dataset
) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("label", note=1, word="blue", weight=12.5)
    with dataset.patch(By.user()) as same:
        same.put("label", note="1", word="blue", weight="12.50")
    assert same.id is None
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]


def test_the_same_row_put_twice_in_one_block_is_written_once(
    tmp_path: Path, dataset: Dataset
) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("label", note="1", word="blue", weight="12.50")
        patch.put("label", note="1", word="blue", weight="12.50")
    assert read(tmp_path, "SELECT note, word, weight, since, until FROM label") == [
        (1, "blue", 12.5, 1, None)
    ]


def test_a_change_of_case_is_a_change_whatever_the_collation(tmp_path: Path) -> None:
    with closing(Dataset(tmp_path, schema=SCHEMA + TONE)) as dataset:
        for name in "blue", "Blue":
            with dataset.patch(By.user()) as patch:
                patch.put("tone", id=1, name=name)
        assert patch.id == 2
        assert [row["name"] for row in dataset.snapshot().rows("tone")] == ["Blue"]


def test_a_row_is_found_by_its_key_under_the_key_columns_own_collation(tmp_path: Path) -> None:
    shade = """
    CREATE TABLE shade (
        name TEXT NOT NULL COLLATE NOCASE,
        depth INTEGER,
        since INTEGER NOT NULL REFERENCES patch (id),
        until INTEGER REFERENCES patch (id),
        PRIMARY KEY (name, since)
    ) STRICT;
    """
    with closing(Dataset(tmp_path, schema=SCHEMA + shade)) as dataset:
        for name in "blue", "Blue":
            with dataset.patch(By.user()) as patch:
                patch.put("shade", name=name, depth=1)
        assert patch.id == 2
        assert [row["name"] for row in dataset.snapshot().rows("shade")] == ["Blue"]


def test_a_block_that_fails_leaves_nothing_behind(tmp_path: Path, dataset: Dataset) -> None:
    with pytest.raises(Failure), dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="first")
        raise Failure
    assert patch.id is None
    assert read(tmp_path, "SELECT * FROM patch") == []
    assert read(tmp_path, "SELECT * FROM note") == []


def test_a_put_that_fails_changes_nothing(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as patch:
        with pytest.raises(sqlite3.IntegrityError):
            patch.put("note", id=1, text=b"\x00")
    assert patch.id is None
    assert read(tmp_path, "SELECT id, text, since, until FROM note") == [(1, "first", 1, None)]
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]


def test_a_block_carries_on_after_a_put_that_fails(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as patch:
        with pytest.raises(sqlite3.IntegrityError):
            patch.put("note", id=1, text=b"\x00")
        patch.put("note", id=2, text="second")
    assert patch.id == 2
    assert read(tmp_path, "SELECT id FROM patch") == [(1,), (2,)]
    assert read(tmp_path, "SELECT id, text, since, until FROM note WHERE 2 IN (since, until)") == [
        (2, "second", 2, None)
    ]


def test_a_patch_whose_transaction_sqlite_rolled_back_is_lost(tmp_path: Path) -> None:
    with closing(Dataset(tmp_path, schema=SCHEMA + NOTE + ROLLS_BACK)) as dataset:
        with pytest.raises(RuntimeError, match="the patch is lost"):
            with dataset.patch(By.user()) as patch:
                patch.put("note", id=1, text="first")
                with pytest.raises(sqlite3.IntegrityError):
                    patch.put("note", id=2, text="roll back")
                assert patch.id is None
                patch.put("note", id=3, text="third")
    assert read(tmp_path, "SELECT * FROM patch") == []
    assert read(tmp_path, "SELECT * FROM note") == []


def test_a_block_whose_transaction_sqlite_rolled_back_fails_at_its_end(tmp_path: Path) -> None:
    with closing(Dataset(tmp_path, schema=SCHEMA + NOTE + ROLLS_BACK)) as dataset:
        with pytest.raises(RuntimeError, match="the patch is lost"):
            with dataset.patch(By.user()) as patch:
                patch.put("note", id=1, text="first")
                with pytest.raises(sqlite3.IntegrityError):
                    patch.put("note", id=2, text="roll back")
    assert patch.id is None
    assert read(tmp_path, "SELECT * FROM patch") == []
    assert read(tmp_path, "SELECT * FROM note") == []


def interrupt_once(dataset: Dataset, *statements: str) -> None:
    """Has SQLite interrupt each statement the first time the dataset runs it."""
    started: list[str] = []
    waiting = list(statements)

    def progress() -> int:
        if not started or started[-1] not in waiting:
            return 0
        waiting.remove(started[-1])
        return 1

    dataset._connection.set_trace_callback(started.append)
    dataset._connection.set_progress_handler(progress, 1)


def test_a_patch_is_lost_when_a_failed_put_cannot_be_undone(
    tmp_path: Path, dataset: Dataset
) -> None:
    put(dataset, id=1, text="first")
    interrupt_once(dataset, "ROLLBACK TO change")
    with pytest.raises(RuntimeError, match="the patch is lost"):
        with dataset.patch(By.user()) as patch:
            with pytest.raises(sqlite3.IntegrityError):
                patch.put("note", id=1, text=b"\x00")
            assert patch.id is None
            patch.put("note", id=2, text="second")
    assert read(tmp_path, "SELECT id, text, since, until FROM note") == [(1, "first", 1, None)]
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]


def test_a_failed_put_raises_its_own_error_when_the_patch_cannot_be_rolled_back_yet(
    tmp_path: Path, dataset: Dataset
) -> None:
    put(dataset, id=1, text="first")
    interrupt_once(dataset, "ROLLBACK TO change", "ROLLBACK")
    with pytest.raises(RuntimeError, match="the patch is lost"):
        with dataset.patch(By.user()) as patch:
            with pytest.raises(sqlite3.IntegrityError):
                patch.put("note", id=1, text=b"\x00")
    assert read(tmp_path, "SELECT id, text, since, until FROM note") == [(1, "first", 1, None)]
    assert read(tmp_path, "SELECT id FROM patch") == [(1,)]


def test_a_put_interrupted_as_it_ends_changes_nothing(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    interrupt_once(dataset, "RELEASE change")
    with dataset.patch(By.user()) as patch:
        with pytest.raises(sqlite3.OperationalError, match="interrupted"):
            patch.put("note", id=1, text="changed")
        assert patch.id is None
        patch.put("note", id=2, text="second")
    assert patch.id == 2
    assert read(tmp_path, "SELECT id, text, since, until FROM note ORDER BY id") == [
        (1, "first", 1, None),
        (2, "second", 2, None),
    ]


def test_a_patch_cannot_be_used_after_its_block_ends(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as made:
        made.put("note", id=1, text="first")
    with pytest.raises(Failure), dataset.patch(By.user()) as failed:
        raise Failure
    for patch in made, failed:
        with pytest.raises(RuntimeError, match="already made"):
            patch.put("note", id=2, text="second")
        with pytest.raises(RuntimeError, match="already made"):
            patch.remove("note", id=1)
        with pytest.raises(RuntimeError, match="already made"):
            patch.add("note", text="third")
        with pytest.raises(RuntimeError, match="already made"):
            patch.rows("note")


def test_a_change_keeps_what_was_there_before(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    put(dataset, id=1, text="second")
    assert read(tmp_path, "SELECT id, text, since, until FROM note ORDER BY since") == [
        (1, "first", 1, 2),
        (1, "second", 2, None),
    ]
    assert notes(dataset.snapshot(1)) == [(1, "first")]
    assert notes(dataset.snapshot(2)) == [(1, "second")]
    assert notes(dataset.snapshot()) == [(1, "second")]


def test_a_column_left_out_of_a_put_is_empty(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    put(dataset, id=1)
    assert notes(dataset.snapshot()) == [(1, None)]


def test_an_added_row_is_given_the_next_number(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        first = patch.add("note", text="one")
        second = patch.add("note", text="two")
    with dataset.patch(By.user()) as patch:
        third = patch.add("note", text="three")
    assert (first, second, third) == (1, 2, 3)
    assert [(row["id"], row["text"]) for row in dataset.snapshot().rows("note")] == [
        (1, "one"),
        (2, "two"),
        (3, "three"),
    ]


def test_a_removed_rows_number_is_not_given_again(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        patch.add("note", text="one")
        patch.add("note", text="two")
    with dataset.patch(By.user()) as patch:
        patch.remove("note", id=2)
    with dataset.patch(By.user()) as patch:
        assert patch.add("note", text="three") == 3


def test_a_number_given_in_a_block_that_failed_is_given_again(dataset: Dataset) -> None:
    with pytest.raises(Failure), dataset.patch(By.user()) as patch:
        assert patch.add("note", text="one") == 1
        raise Failure
    with dataset.patch(By.user()) as patch:
        assert patch.add("note", text="one") == 1


def test_add_refuses_a_key_and_a_table_whose_key_is_not_one_integer(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        with pytest.raises(ValueError, match="a new thing is given its id"):
            patch.add("note", id=5, text="x")
        with pytest.raises(ValueError, match="numbered only by a key of one INTEGER column"):
            patch.add("label", weight=1.0)
        with pytest.raises(ValueError, match="is not a table that keeps history"):
            patch.add("patch")
    assert dataset.snapshot().patch == 0


def test_add_refuses_a_key_of_one_column_that_is_not_an_integer(tmp_path: Path) -> None:
    dataset = Dataset(tmp_path, schema=SCHEMA + WORD)
    with dataset.patch(By.user()) as patch:
        with pytest.raises(ValueError, match="numbered only by a key of one INTEGER column"):
            patch.add("word", meaning="a unit of language")
    assert dataset.snapshot().rows("word") == []
    dataset.close()


def test_a_key_of_two_columns_tells_rows_apart(tmp_path: Path, dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("label", note=1, word="blue", weight=1.0)
        patch.put("label", note=1, word="green", weight=1.0)
    with dataset.patch(By.user()) as patch:
        patch.put("label", note=1, word="blue", weight=2.0)
        with pytest.raises(ValueError):
            patch.remove("label", note=1)
    assert read(tmp_path, "SELECT word, weight, since, until FROM label ORDER BY rowid") == [
        ("blue", 1.0, 1, 2),
        ("green", 1.0, 1, None),
        ("blue", 2.0, 2, None),
    ]


def test_a_removed_row_stays_in_earlier_snapshots_and_leaves_later_ones(
    tmp_path: Path, dataset: Dataset
) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as removal:
        removal.remove("note", id=1)
    with dataset.patch(By.user()) as again:
        again.remove("note", id=1)
    assert notes(dataset.snapshot(1)) == [(1, "first")]
    assert notes(dataset.snapshot(2)) == []
    assert read(tmp_path, "SELECT id, text, since, until FROM note") == [(1, "first", 1, 2)]
    assert again.id is None
    assert read(tmp_path, "SELECT id FROM patch") == [(1,), (2,)]


def test_a_snapshot_stays_the_same_when_later_patches_are_made(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    snapshot = dataset.snapshot()
    with dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="second")
        patch.put("note", id=2, text="third")
    assert snapshot.patch == 1
    assert notes(snapshot) == [(1, "first")]


def test_a_snapshot_inside_a_block_leaves_out_the_patch_being_made(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="second")
        inside = dataset.snapshot()
        assert (inside.patch, notes(inside)) == (1, [(1, "first")])
        assert dataset.snapshot(START + timedelta(hours=1)).patch == 1
    assert notes(dataset.snapshot()) == [(1, "second")]


def test_a_snapshot_from_inside_a_failed_block_stays_the_same(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with pytest.raises(Failure), dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="second")
        inside = dataset.snapshot()
        raise Failure
    with dataset.patch(By.user()) as later:
        later.put("note", id=1, text="third")
    assert later.id == 2
    assert notes(inside) == [(1, "first")]


def test_snapshot_refuses_the_patch_being_made(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with dataset.patch(By.user()) as patch:
        patch.put("note", id=1, text="second")
        with pytest.raises(ValueError, match="there is no patch 2"):
            dataset.snapshot(patch.id)


def test_rows_are_found_by_column_values_and_come_in_key_order(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("note", id=2, text="second")
        patch.put("note", id=1, text="first")
    snapshot = dataset.snapshot()
    assert notes(snapshot) == [(1, "first"), (2, "second")]
    assert [row["id"] for row in snapshot.rows("note", text="second")] == [2]


def test_rows_come_in_order_of_every_key_column(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        patch.put("label", note=1, word="green")
        patch.put("label", note=1, word="blue")
        patch.put("label", note=2, word="blue")
    rows = dataset.snapshot().rows("label")
    assert [(row["note"], row["word"]) for row in rows] == [(1, "blue"), (1, "green"), (2, "blue")]


@pytest.mark.parametrize(
    ("table", "where"),
    [
        pytest.param("note", {"colour": "red"}, id="unknown column"),
        pytest.param("note", {"since": 1}, id="since"),
        pytest.param("patch", {}, id="patch"),
        pytest.param("absent", {}, id="missing table"),
    ],
)
def test_rows_refuses_bad_columns_and_tables_that_keep_no_history(
    dataset: Dataset, table: str, where: dict[str, Value]
) -> None:
    put(dataset, id=1, text="first")
    with pytest.raises(ValueError):
        dataset.snapshot().rows(table, **where)


def test_a_patch_reads_the_current_rows_with_its_own_changes(dataset: Dataset) -> None:
    put(dataset, id=1, text="one")
    with dataset.patch(By.user()) as patch:
        assert [row["id"] for row in patch.rows("note")] == [1]
        patch.put("note", id=2, text="two")
        assert [row["id"] for row in patch.rows("note")] == [1, 2]
        patch.remove("note", id=1)
        assert [row["id"] for row in patch.rows("note")] == [2]
        assert [row["id"] for row in patch.rows("note", text="two")] == [2]
        assert patch.rows("note", text="one") == []
        assert [row["id"] for row in dataset.snapshot().rows("note")] == [1]


def test_patch_rows_refuses_bad_columns_and_tables_that_keep_no_history(dataset: Dataset) -> None:
    with dataset.patch(By.user()) as patch:
        with pytest.raises(ValueError, match="rows cannot be found by nope"):
            patch.rows("note", nope=1)
        with pytest.raises(ValueError, match="is not a table that keeps history"):
            patch.rows("patch")


def test_a_snapshot_can_be_asked_for_by_time(dataset: Dataset, clock: Clock) -> None:
    for hours, text in (0, "first"), (1, "second"), (2, "third"):
        clock.time = START + timedelta(hours=hours)
        put(dataset, id=1, text=text)
    between = dataset.snapshot(START + timedelta(minutes=30))
    before = dataset.snapshot(START - timedelta(minutes=30))
    assert (between.patch, notes(between)) == (1, [(1, "first")])
    assert (before.patch, notes(before)) == (0, [])


def test_patch_times_never_go_backwards(tmp_path: Path, dataset: Dataset, clock: Clock) -> None:
    put(dataset, id=1, text="first")
    clock.time = START - timedelta(hours=1)
    put(dataset, id=1, text="second")
    assert read(tmp_path, "SELECT at FROM patch ORDER BY id") == [
        ("2026-11-28T12:00:00.000Z",),
        ("2026-11-28T12:00:00.000Z",),
    ]


def test_snapshot_refuses_a_patch_that_does_not_exist(dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    for patch in 2, -1:
        with pytest.raises(ValueError, match=f"there is no patch {patch}"):
            dataset.snapshot(patch)


def test_a_patch_changes_a_row_once(tmp_path: Path, dataset: Dataset) -> None:
    with pytest.raises(ValueError, match="a patch changes a row once"):
        with dataset.patch(By.user()) as patch:
            patch.put("note", id=1, text="first")
            patch.put("note", id=1, text="second")
    with pytest.raises(ValueError, match="a patch changes a row once"):
        with dataset.patch(By.user()) as patch:
            patch.put("note", id=1, text="first")
            patch.remove("note", id=1)
    assert read(tmp_path, "SELECT * FROM patch") == []
    assert read(tmp_path, "SELECT * FROM note") == []


@pytest.mark.parametrize(
    "change",
    [
        pytest.param(lambda patch: patch.put("note", id=1, colour="red"), id="unknown column"),
        pytest.param(lambda patch: patch.put("note", text="first"), id="key column left out"),
        pytest.param(lambda patch: patch.put("label", note=1), id="second key column left out"),
        pytest.param(lambda patch: patch.put("note", id=1, since=1), id="since given"),
        pytest.param(lambda patch: patch.remove("note", id=1, text="first"), id="remove by text"),
        pytest.param(lambda patch: patch.put("patch", id=1), id="put to patch"),
        pytest.param(lambda patch: patch.remove("patch", id=1), id="remove from patch"),
        pytest.param(lambda patch: patch.put("absent", id=1), id="put to a missing table"),
        pytest.param(lambda patch: patch.remove("absent", id=1), id="remove from a missing table"),
    ],
)
def test_put_and_remove_refuse_bad_columns_and_tables_that_keep_no_history(
    dataset: Dataset, change: Callable[[Patch], None]
) -> None:
    with dataset.patch(By.user()) as patch:
        with pytest.raises(ValueError):
            change(patch)


NEWER_PATCH = "INSERT INTO patch (at, by_kind) VALUES ('2026-11-28T12:00:03.000Z', 'user')"


@pytest.mark.parametrize(
    "statements",
    [
        pytest.param(
            [NEWER_PATCH, "UPDATE note SET text = 'changed', until = 3 WHERE until IS NULL"],
            id="change text",
        ),
        pytest.param(
            [NEWER_PATCH, "UPDATE note SET since = 3, until = 3 WHERE until IS NULL"],
            id="change since",
        ),
        pytest.param(
            ["UPDATE note SET until = 1 WHERE until IS NULL"], id="replace under an older patch"
        ),
        pytest.param(
            [NEWER_PATCH, "UPDATE note SET until = 3 WHERE since = 1"], id="replace a row again"
        ),
        pytest.param(["UPDATE note SET until = NULL WHERE since = 1"], id="clear until"),
        pytest.param(
            ["UPDATE OR REPLACE note SET rowid = 1 WHERE rowid = 2"], id="move a row over another"
        ),
        pytest.param(["DELETE FROM note WHERE since = 1"], id="delete a row"),
        pytest.param(
            ["INSERT INTO note (id, text, since) VALUES (2, 'third', 1)"],
            id="write under an older patch",
        ),
        pytest.param(
            ["INSERT INTO note (id, text, since, until) VALUES (2, 'third', 2, 2)"],
            id="write a row already replaced",
        ),
        pytest.param(
            [NEWER_PATCH, "INSERT INTO note (id, text, since) VALUES (1, 'third', 3)"],
            id="write a second current row",
        ),
        pytest.param(
            ["INSERT OR REPLACE INTO note (id, text, since) VALUES (1, 'gone', 2)"],
            id="write over the current row",
        ),
        pytest.param(
            [NEWER_PATCH, "INSERT OR REPLACE INTO note (id, text, since) VALUES (1, 'gone', 3)"],
            id="write over the current row under a newer patch",
        ),
        pytest.param(
            [
                NEWER_PATCH,
                "INSERT INTO note (id, text, since) VALUES (2, 'third', 3)",
                "UPDATE note SET until = 3 WHERE id = 2",
                "INSERT OR REPLACE INTO note (id, text, since) VALUES (2, 'gone', 3)",
            ],
            id="write over a row its own patch replaced",
        ),
        pytest.param(
            ["UPDATE patch SET at = '2026-01-01T00:00:00.000Z' WHERE id = 1"],
            id="change a patch",
        ),
        pytest.param(
            ["REPLACE INTO patch (id, at, by_kind) VALUES (1, '2000-01-01T00:00:00.000Z', 'user')"],
            id="replace a patch",
        ),
        pytest.param(
            ["INSERT INTO patch (id, at, by_kind) VALUES (-1, '2026-11-28T12:00:03.000Z', 'user')"],
            id="number a patch below one",
        ),
        pytest.param(["DELETE FROM patch WHERE id = 2"], id="delete a patch"),
    ],
)
def test_the_database_refuses_to_rewrite_history_from_any_tool(
    tmp_path: Path, dataset: Dataset, statements: list[str]
) -> None:
    put(dataset, id=1, text="first")
    put(dataset, id=1, text="second")
    *before, refused = statements
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as other:

        def history() -> list[list[Any]]:
            return [
                other.execute("SELECT rowid, * FROM note ORDER BY rowid").fetchall(),
                other.execute("SELECT * FROM patch ORDER BY id").fetchall(),
            ]

        for statement in before:
            other.execute(statement)
        kept = history()
        with pytest.raises(sqlite3.IntegrityError):
            other.execute(refused)
        assert history() == kept


def test_the_database_refuses_a_change_of_case_whatever_the_collation(tmp_path: Path) -> None:
    with closing(Dataset(tmp_path, schema=SCHEMA + TONE)) as dataset:
        for name in "blue", "Blue":
            with dataset.patch(By.user()) as patch:
                patch.put("tone", id=1, name=name)
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as other:
        other.execute(NEWER_PATCH)
        with pytest.raises(sqlite3.IntegrityError):
            other.execute("UPDATE tone SET name = 'BLUE', until = 3 WHERE until IS NULL")


def test_the_database_is_in_wal_mode(tmp_path: Path, dataset: Dataset) -> None:
    assert read(tmp_path, "PRAGMA journal_mode") == [("wal",)]


def test_foreign_keys_are_enforced(tmp_path: Path) -> None:
    mark = """
    CREATE TABLE mark (
        note INTEGER NOT NULL,
        seen INTEGER REFERENCES patch (id),
        since INTEGER NOT NULL REFERENCES patch (id),
        until INTEGER REFERENCES patch (id),
        PRIMARY KEY (note, since)
    ) STRICT;
    """
    with closing(Dataset(tmp_path, schema=SCHEMA + mark)) as dataset:
        with pytest.raises(sqlite3.IntegrityError), dataset.patch(By.user()) as patch:
            patch.put("mark", note=1, seen=99)


def test_a_directory_that_does_not_exist_yet_is_created(tmp_path: Path) -> None:
    directory = tmp_path / "outer" / "inner"
    with closing(Dataset(directory, schema=SCHEMA + TABLES)):
        pass
    assert (directory / "duplex.db").is_file()


def test_reopening_a_directory_keeps_its_dataset(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    dataset.close()
    with closing(Dataset(tmp_path, schema=SCHEMA + TABLES)) as reopened:
        snapshot = reopened.snapshot()
        assert (snapshot.patch, notes(snapshot)) == (1, [(1, "first")])
        with reopened.patch(By.user()) as patch:
            patch.put("note", id=2, text="second")
        assert patch.id == 2


def test_opening_an_existing_dataset_takes_no_write_lock(tmp_path: Path, dataset: Dataset) -> None:
    put(dataset, id=1, text="first")
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as other:
        other.execute("BEGIN IMMEDIATE")
        with closing(Dataset(tmp_path, schema=SCHEMA + TABLES)) as opened:
            assert notes(opened.snapshot()) == [(1, "first")]


def test_a_directory_made_with_a_different_schema_is_refused(
    tmp_path: Path, dataset: Dataset
) -> None:
    put(dataset, id=1, text="first")
    dataset.close()
    with pytest.raises(DifferentSchema):
        Dataset(tmp_path, schema=SCHEMA)
    with closing(Dataset(tmp_path, schema=SCHEMA + TABLES)) as reopened:
        assert notes(reopened.snapshot()) == [(1, "first")]


def test_a_table_defined_differently_under_the_same_name_is_refused(
    tmp_path: Path, dataset: Dataset
) -> None:
    dataset.close()
    stricter = NOTE.replace("text TEXT,", "text TEXT NOT NULL,")
    assert stricter != NOTE
    with pytest.raises(DifferentSchema):
        Dataset(tmp_path, schema=SCHEMA + stricter + LABEL)


def test_a_dataset_that_lost_a_guard_is_refused(tmp_path: Path, dataset: Dataset) -> None:
    dataset.close()
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as other:
        other.execute("DROP TRIGGER note_never_deleted")
    with pytest.raises(DifferentSchema):
        Dataset(tmp_path, schema=SCHEMA + TABLES)


def test_statistics_made_by_another_tool_do_not_stop_the_dataset_opening(
    tmp_path: Path, dataset: Dataset
) -> None:
    put(dataset, id=1, text="first")
    dataset.close()
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as other:
        other.execute("ANALYZE")
    with closing(Dataset(tmp_path, schema=SCHEMA + TABLES)) as reopened:
        assert notes(reopened.snapshot()) == [(1, "first")]


@pytest.mark.parametrize(
    "table",
    [
        pytest.param(
            "CREATE TABLE tag (id INTEGER PRIMARY KEY, name TEXT) STRICT;",
            id="without since and until",
        ),
        pytest.param(
            "CREATE TABLE tag (id INTEGER NOT NULL, since INTEGER NOT NULL,"
            " PRIMARY KEY (id, since)) STRICT;",
            id="since without until",
        ),
        pytest.param(
            "CREATE TABLE tag (id INTEGER NOT NULL, since INTEGER NOT NULL, until INTEGER,"
            " PRIMARY KEY (since, id)) STRICT;",
            id="key that does not end with since",
        ),
        pytest.param(
            "CREATE TABLE tag (id INTEGER NOT NULL, since INTEGER NOT NULL, until INTEGER,"
            " PRIMARY KEY (since)) STRICT;",
            id="key of since alone",
        ),
        pytest.param(
            "CREATE TABLE tag (id INTEGER, since INTEGER, until INTEGER, PRIMARY KEY (id, since));",
            id="key that can be empty",
        ),
        pytest.param(
            "CREATE TABLE sqlitex (id INTEGER PRIMARY KEY, name TEXT) STRICT;",
            id="name that starts like sqlite_",
        ),
    ],
)
def test_a_schema_with_a_table_that_keeps_no_history_is_refused(tmp_path: Path, table: str) -> None:
    with pytest.raises(ValueError, match="every table but patch keeps history"):
        Dataset(tmp_path, schema=SCHEMA + table)
    assert not (tmp_path / "duplex.db").exists()


def test_the_definitions_stored_in_the_database_carry_their_comments(
    tmp_path: Path, dataset: Dataset
) -> None:
    [(definition,)] = read(tmp_path, "SELECT sql FROM sqlite_master WHERE name = 'patch'")
    assert "One recorded step that changed the dataset." in definition
