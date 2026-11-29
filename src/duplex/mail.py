"""Mail: the entry type of a mail message, and the fields read from its original form.

DATASET.md says how the fields are laid out.
"""

import re
from collections.abc import Callable
from datetime import UTC
from email import policy
from email.headerregistry import DateHeader
from email.message import EmailMessage
from email.parser import BytesParser

from duplex import entries
from duplex.dataset import Dataset, Patch, Value, timestamp

VERSION = 1
"""The newest version of the mail entry type."""


def take_in(
    dataset: Dataset, patch: Patch, *, source: str, account: str, known_as: str, original: str
) -> int:
    """Takes in one mail message that a source reports, and returns its entry's number.

    `original` names the kept file that holds the whole message. The message's fields are read
    from it, unless they were read before.
    """
    entry = entries.take_in(
        dataset,
        patch,
        source=source,
        account=account,
        known_as=known_as,
        type="mail",
        original=original,
    )
    if not patch.rows("mail", entry=entry):
        fields = read(dataset.files.path(original).read_bytes())
        patch.put("mail", entry=entry, version=VERSION, **fields)
    return entry


def read(original: bytes) -> dict[str, Value]:
    """Reads the fields of a mail message from its original form.

    A field that the message does not state, or states in a way that cannot be read, is None.
    """
    try:
        message = BytesParser(policy=policy.default).parsebytes(original, headersonly=True)
    except Exception:
        message = EmailMessage()  # Read as a message that states nothing.
    return {field: _attempt(reader, message) for field, reader in _READERS.items()}


def _attempt(reader: Callable[[EmailMessage], Value], message: EmailMessage) -> Value:
    """Reads one field, or None when the parser fails on what the message states."""
    try:
        return reader(message)
    except Exception:
        return None


def _message_id(message: EmailMessage) -> str | None:
    stated = _text(message["message-id"])
    if stated is None:
        return None
    bracketed = re.search(r"<([^<>]*)>", stated)
    return _text(bracketed[1]) if bracketed else stated


def _sent(message: EmailMessage) -> str | None:
    stated = message["date"]
    if not isinstance(stated, DateHeader) or stated.datetime is None:
        return None
    moment = stated.datetime
    if moment.tzinfo is None:  # The message gives no zone, which is read as UTC.
        moment = moment.replace(tzinfo=UTC)
    return timestamp(moment)


def _subject(message: EmailMessage) -> str | None:
    return _text(message["subject"])


def _text(stated: object) -> str | None:
    """What a header states as text, or None if the header is absent or empty."""
    if stated is None:
        return None
    return str(stated).strip() or None


_READERS: dict[str, Callable[[EmailMessage], Value]] = {
    "message_id": _message_id,
    "sent": _sent,
    "subject": _subject,
}
