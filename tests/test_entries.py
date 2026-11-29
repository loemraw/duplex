"""Tests of entries: taking in what a source reports."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest

from duplex.dataset import By, Dataset
from duplex.entries import take_in

START = datetime(2026, 11, 28, 12, tzinfo=UTC)


@pytest.fixture
def dataset(tmp_path: Path) -> Iterator[Dataset]:
    dataset = Dataset(tmp_path, now=lambda: START)
    yield dataset
    dataset.close()


def take(
    dataset: Dataset,
    *,
    source: str = "demo",
    account: str = "ada@example.com",
    known_as: str = "m1",
    type: str = "mail",
    content: bytes = b"hello",
) -> int:
    """Keeps the content and takes in one entry in a patch of its own."""
    original = dataset.files.keep(content)
    with dataset.patch(By.connector("demo")) as patch:
        return take_in(
            dataset,
            patch,
            source=source,
            account=account,
            known_as=known_as,
            type=type,
            original=original,
        )


def entries(dataset: Dataset) -> list[tuple[int, str, str, str]]:
    return [
        (row["id"], row["source"], row["account"], row["known_as"])
        for row in dataset.snapshot().rows("entry")
    ]


def test_an_entry_is_taken_in_with_where_it_came_from(dataset: Dataset) -> None:
    entry = take(dataset)
    assert entry == 1
    (row,) = dataset.snapshot().rows("entry")
    assert dict(row) == {
        "id": 1,
        "source": "demo",
        "account": "ada@example.com",
        "known_as": "m1",
        "type": "mail",
        "original": dataset.files.keep(b"hello"),
        "since": 1,
        "until": None,
    }


def test_entries_are_numbered_in_the_order_they_are_taken_in(dataset: Dataset) -> None:
    assert [take(dataset, known_as=name) for name in ("m1", "m2", "m3")] == [1, 2, 3]


def test_an_entry_reported_again_stays_the_one_entry(dataset: Dataset) -> None:
    assert take(dataset) == 1
    assert take(dataset) == 1
    assert entries(dataset) == [(1, "demo", "ada@example.com", "m1")]
    assert dataset.snapshot().patch == 1


def test_an_entry_reported_twice_in_one_block_is_taken_in_once(dataset: Dataset) -> None:
    original = dataset.files.keep(b"hello")
    with dataset.patch(By.connector("demo")) as patch:
        numbers = [
            take_in(
                dataset,
                patch,
                source="demo",
                account="ada@example.com",
                known_as="m1",
                type="mail",
                original=original,
            )
            for _ in range(2)
        ]
    assert numbers == [1, 1]
    assert len(entries(dataset)) == 1


def test_the_same_name_from_another_account_or_source_is_another_entry(dataset: Dataset) -> None:
    assert take(dataset) == 1
    assert take(dataset, account="grace@example.com") == 2
    assert take(dataset, source="other") == 3
    assert entries(dataset) == [
        (1, "demo", "ada@example.com", "m1"),
        (2, "demo", "grace@example.com", "m1"),
        (3, "other", "ada@example.com", "m1"),
    ]


@pytest.mark.parametrize("change", [{"content": b"other"}, {"type": "chat"}])
def test_an_entry_reported_again_as_a_different_entry_is_refused(
    dataset: Dataset, change: dict[str, Any]
) -> None:
    take(dataset)
    with pytest.raises(
        ValueError, match="demo ada@example.com m1: reported before as a different entry"
    ):
        take(dataset, **change)
    (row,) = dataset.snapshot().rows("entry")
    assert (row["type"], row["original"]) == ("mail", dataset.files.keep(b"hello"))
    assert dataset.snapshot().patch == 1


def test_an_entry_whose_original_form_is_not_kept_is_refused(dataset: Dataset) -> None:
    with dataset.patch(By.connector("demo")) as patch:
        with pytest.raises(FileNotFoundError):
            take_in(
                dataset,
                patch,
                source="demo",
                account="ada@example.com",
                known_as="m1",
                type="mail",
                original="a" * 64,
            )
        with pytest.raises(ValueError, match="is not the name of a file"):
            take_in(
                dataset,
                patch,
                source="demo",
                account="ada@example.com",
                known_as="m1",
                type="mail",
                original="hello",
            )
    assert entries(dataset) == []


def test_an_entry_is_never_changed_or_removed(dataset: Dataset) -> None:
    take(dataset)
    original = dataset.files.keep(b"hello")
    with dataset.patch(By.user()) as patch:
        with pytest.raises(sqlite3.IntegrityError, match="an entry is never changed or removed"):
            patch.remove("entry", id=1)
        with pytest.raises(sqlite3.IntegrityError, match="an entry is never changed or removed"):
            patch.put(
                "entry",
                id=1,
                source="demo",
                account="ada@example.com",
                known_as="m1",
                type="chat",
                original=original,
            )
    (row,) = dataset.snapshot().rows("entry")
    assert row["type"] == "mail"
    assert row["until"] is None
    assert dataset.snapshot().patch == 1


@pytest.mark.parametrize("original", ["hello", "A" * 64, "g" * 64, "a" * 63, "a" * 65])
def test_the_database_refuses_an_original_that_is_not_a_files_name(
    dataset: Dataset, original: str
) -> None:
    with dataset.patch(By.connector("demo")) as patch:
        with pytest.raises(sqlite3.IntegrityError):
            patch.add(
                "entry",
                source="demo",
                account="ada@example.com",
                known_as="m1",
                type="mail",
                original=original,
            )
    assert entries(dataset) == []


def test_the_database_refuses_two_entries_that_an_account_reports_by_one_name(
    dataset: Dataset,
) -> None:
    original = dataset.files.keep(b"hello")
    row = {
        "source": "demo",
        "account": "ada@example.com",
        "known_as": "m1",
        "type": "mail",
        "original": original,
    }
    with dataset.patch(By.connector("demo")) as patch:
        assert patch.add("entry", **row) == 1
        with pytest.raises(sqlite3.IntegrityError, match="already has an entry known as this"):
            patch.add("entry", **row)
    assert len(entries(dataset)) == 1


def test_the_database_refuses_to_replace_an_entry_from_any_tool(
    tmp_path: Path, dataset: Dataset
) -> None:
    take(dataset)
    original = dataset.files.keep(b"other")
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as connection:
        connection.execute(
            "INSERT INTO patch (at, by_kind) VALUES ('2026-11-28T13:00:00.000Z', 'user')"
        )
        with pytest.raises(sqlite3.IntegrityError, match="already has an entry known as this"):
            connection.execute(
                "INSERT OR REPLACE INTO entry"
                " (id, source, account, known_as, type, original, since)"
                " VALUES (7, 'demo', 'ada@example.com', 'm1', 'chat', ?, 2)",
                (original,),
            )
    assert entries(dataset) == [(1, "demo", "ada@example.com", "m1")]


def test_when_an_entry_was_taken_in_is_read_from_its_patch(
    tmp_path: Path, dataset: Dataset
) -> None:
    take(dataset)
    with closing(sqlite3.connect(tmp_path / "duplex.db")) as connection:
        rows = connection.execute(
            "SELECT patch.at, patch.by_kind, patch.by_name"
            " FROM entry JOIN patch ON patch.id = entry.since"
        ).fetchall()
    assert rows == [("2026-11-28T12:00:00.000Z", "connector", "demo")]
