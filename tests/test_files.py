"""Tests of the files a dataset keeps beside its database."""

import hashlib
import os
import stat
from collections.abc import Iterator
from pathlib import Path

import pytest

from duplex.dataset import Dataset


@pytest.fixture
def dataset(tmp_path: Path) -> Iterator[Dataset]:
    dataset = Dataset(tmp_path)
    yield dataset
    dataset.close()


class Steps:
    """Records every sync and rename that a keep makes, in order."""

    def __init__(self, directory: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        self._directory = directory
        self._steps: list[tuple[int, int | None] | None] = []
        fsync, rename = os.fsync, os.rename

        def record_fsync(descriptor: int) -> None:
            status = os.fstat(descriptor)
            size = status.st_size if stat.S_ISREG(status.st_mode) else None
            self._steps.append((status.st_ino, size))
            fsync(descriptor)

        def record_rename(source: Path, target: Path) -> None:
            self._steps.append(None)
            rename(source, target)

        monkeypatch.setattr(os, "fsync", record_fsync)
        monkeypatch.setattr(os, "rename", record_rename)

    def taken(self) -> list[str]:
        """The steps since the last call, each sync naming what it synced in the directory.

        A file is given with the size it had when it was synced.
        """
        paths = [self._directory, *self._directory.rglob("*")]
        names = {path.stat().st_ino: path.relative_to(self._directory).as_posix() for path in paths}
        steps = []
        for step in self._steps:
            if step is None:
                steps.append("rename")
            else:
                inode, size = step
                steps.append(f"sync {names[inode]}" + ("" if size is None else f" of {size} bytes"))
        self._steps.clear()
        return steps


def test_a_file_is_named_after_its_content(tmp_path: Path, dataset: Dataset) -> None:
    name = dataset.files.keep(b"hello")
    assert name == hashlib.sha256(b"hello").hexdigest()
    path = dataset.files.path(name)
    assert path == tmp_path / "files" / name[:2] / name
    assert path.read_bytes() == b"hello"


def test_the_same_content_is_kept_once(tmp_path: Path, dataset: Dataset) -> None:
    name = dataset.files.keep(b"hello")
    path = dataset.files.path(name)
    before = path.stat()
    assert dataset.files.keep(b"hello") == name
    after = path.stat()
    assert (after.st_ino, after.st_mtime_ns) == (before.st_ino, before.st_mtime_ns)
    kept = [file for file in (tmp_path / "files").rglob("*") if file.is_file()]
    assert kept == [path]


def test_different_content_is_kept_under_different_names(dataset: Dataset) -> None:
    one = dataset.files.keep(b"one")
    two = dataset.files.keep(b"two")
    assert one != two
    assert dataset.files.path(one).read_bytes() == b"one"
    assert dataset.files.path(two).read_bytes() == b"two"


def test_empty_content_can_be_kept(dataset: Dataset) -> None:
    name = dataset.files.keep(b"")
    assert dataset.files.path(name).read_bytes() == b""


def test_a_kept_file_is_read_only(dataset: Dataset) -> None:
    name = dataset.files.keep(b"hello")
    mode = stat.S_IMODE(dataset.files.path(name).stat().st_mode)
    assert mode & 0o222 == 0
    assert mode & 0o400


def test_a_file_and_its_directories_are_synced_before_keep_returns(
    tmp_path: Path, dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    steps = Steps(tmp_path, monkeypatch)
    name = dataset.files.keep(b"hello")
    shard = f"files/{name[:2]}"
    assert steps.taken() == [
        "sync .",
        "sync files",
        f"sync {shard}/{name} of 5 bytes",
        "rename",
        f"sync {shard}",
    ]


def test_content_that_is_already_kept_is_synced_again(
    tmp_path: Path, dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    name = dataset.files.keep(b"hello")
    shard = f"files/{name[:2]}"
    steps = Steps(tmp_path, monkeypatch)
    assert dataset.files.keep(b"hello") == name
    assert steps.taken() == [f"sync {shard}"]
    other = Dataset(tmp_path)
    assert other.files.keep(b"hello") == name
    assert steps.taken() == ["sync .", "sync files", f"sync {shard}"]
    other.close()


def test_a_directory_whose_sync_failed_is_synced_by_the_next_keep(
    tmp_path: Path, dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(_: int) -> None:
        raise OSError("the disk failed")

    with monkeypatch.context() as patched:
        patched.setattr(os, "fsync", fail)
        with pytest.raises(OSError, match="the disk failed"):
            dataset.files.keep(b"hello")
    steps = Steps(tmp_path, monkeypatch)
    name = dataset.files.keep(b"hello")
    shard = f"files/{name[:2]}"
    assert steps.taken() == [
        "sync .",
        "sync files",
        f"sync {shard}/{name} of 5 bytes",
        "rename",
        f"sync {shard}",
    ]


def test_a_file_being_written_is_whole_under_a_name_ending_in_part(
    dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    seen: list[tuple[Path, str, bytes]] = []
    rename = os.rename

    def look(source: Path, target: Path) -> None:
        seen.append((source.parent, source.suffix, source.read_bytes()))
        rename(source, target)

    monkeypatch.setattr(os, "rename", look)
    path = dataset.files.path(dataset.files.keep(b"hello"))
    assert seen == [(path.parent, ".part", b"hello")]


def test_two_keeps_of_the_same_content_at_once_both_succeed(
    tmp_path: Path, dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    other = Dataset(tmp_path)
    rename = os.rename

    def rename_after_the_other(source: Path, target: Path) -> None:
        monkeypatch.setattr(os, "rename", rename)
        assert other.files.keep(b"hello") == target.name
        rename(source, target)

    monkeypatch.setattr(os, "rename", rename_after_the_other)
    name = dataset.files.keep(b"hello")
    other.close()
    path = dataset.files.path(name)
    assert path.read_bytes() == b"hello"
    assert [file for file in (tmp_path / "files").rglob("*") if file.is_file()] == [path]


def test_content_that_fails_to_be_written_is_not_kept(
    tmp_path: Path, dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object) -> None:
        raise OSError("the disk failed")

    with monkeypatch.context() as patched:
        patched.setattr(os, "rename", fail)
        with pytest.raises(OSError, match="the disk failed"):
            dataset.files.keep(b"hello")
    assert [file for file in (tmp_path / "files").rglob("*") if file.is_file()] == []
    name = hashlib.sha256(b"hello").hexdigest()
    with pytest.raises(FileNotFoundError):
        dataset.files.path(name)
    assert dataset.files.keep(b"hello") == name
    assert dataset.files.path(name).read_bytes() == b"hello"


def test_a_kept_file_is_found_when_the_dataset_is_opened_again(
    tmp_path: Path, dataset: Dataset
) -> None:
    name = dataset.files.keep(b"hello")
    dataset.close()
    again = Dataset(tmp_path)
    assert again.files.path(name).read_bytes() == b"hello"
    again.close()


@pytest.mark.parametrize(
    "name",
    [
        "",
        "abc",
        "A" * 64,
        "g" * 64,
        "a" * 63,
        "a" * 65,
        "a" * 64 + "\n",
        "../" + "a" * 61,
        "a" * 31 + "/" + "a" * 32,
    ],
)
def test_path_refuses_a_name_that_is_not_a_files_name(dataset: Dataset, name: str) -> None:
    with pytest.raises(ValueError, match="is not the name of a file"):
        dataset.files.path(name)


def test_path_refuses_a_file_that_is_not_kept(dataset: Dataset) -> None:
    with pytest.raises(FileNotFoundError, match="no file"):
        dataset.files.path("a" * 64)
