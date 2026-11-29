"""The files a dataset keeps beside its database, each named after its content.

DATASET.md says where they are and how a row refers to one.
"""

import hashlib
import os
import re
import secrets
from contextlib import suppress
from pathlib import Path

_NAME = re.compile(r"[0-9a-f]{64}")


class Files:
    """The files kept in a dataset's directory."""

    def __init__(self, directory: Path) -> None:
        self._directory = directory / "files"
        self._lasting: set[Path] = set()

    def keep(self, content: bytes) -> str:
        """Keeps content as a file, and returns the file's name: the SHA-256 of the content.

        The file is whole and lasting when this returns, so a patch can then name it.
        Content that is already kept is not written again.
        """
        name = hashlib.sha256(content).hexdigest()
        path = self._at(name)
        self._make(self._directory)
        self._make(path.parent)
        if not path.is_file():
            part = path.with_name(f"{name}.{secrets.token_hex(8)}.part")
            try:
                with open(part, "xb", opener=_create_read_only) as file:
                    file.write(content)
                    file.flush()
                    os.fsync(file.fileno())
                os.rename(part, path)
            except BaseException:
                with suppress(FileNotFoundError):
                    part.unlink()
                raise
        # Synced even when the file was there already: the keep that wrote it may have
        # stopped short.
        _sync(path.parent)
        return name

    def path(self, name: str) -> Path:
        """Where a kept file is."""
        if _NAME.fullmatch(name) is None:
            raise ValueError(f"{name!r} is not the name of a file")
        path = self._at(name)
        if not path.is_file():
            raise FileNotFoundError(f"no file {name} is kept")
        return path

    def _make(self, directory: Path) -> None:
        """Makes sure a directory is there and lasts, the first time it is used.

        One that is there already is synced as well, in case whatever created it stopped short.
        """
        if directory not in self._lasting:
            directory.mkdir(exist_ok=True)
            _sync(directory.parent)
            self._lasting.add(directory)

    def _at(self, name: str) -> Path:
        return self._directory / name[:2] / name


def _create_read_only(path: str, flags: int) -> int:
    """Creates a file with read-only permissions, and returns a descriptor that can write to it.

    The permissions apply to every later open, so the file is written through this descriptor
    alone.
    """
    return os.open(path, flags, 0o444)


def _sync(directory: Path) -> None:
    """Makes a change to what a directory lists last through a loss of power."""
    descriptor = os.open(directory, os.O_RDONLY)
    try:
        os.fsync(descriptor)
    finally:
        os.close(descriptor)
