"""Mail: the entry type of a mail message.

A connector reads a message's fields and reports them with the message. `read` reads them from
a message in the standard format, for every connector whose source holds mail in it.
DATASET.md says how the fields are laid out.
"""

import re
from collections.abc import Callable
from contextlib import suppress
from datetime import datetime, timedelta, timezone
from email import policy
from email.message import EmailMessage
from email.parser import BytesParser
from typing import TypedDict

from duplex import entries
from duplex.dataset import Dataset, Patch, timestamp

VERSION = 1
"""The newest version of the mail entry type."""

_LONGEST = 10_000
"""The most characters a header can state and still be read: a longer one takes too long."""

_LARGEST = 1_000_000
"""The most bytes a message's headers can take and still be read."""

_HEADERS_END = re.compile(rb"\r?\n\r?\n")
_COMMENT = re.compile(r"\([^()]*\)")
_DATE = re.compile(
    r"(?:[A-Za-z]{3}\s*,)?\s*(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2,4})"
    r"\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([+-]\d{4}|[A-Za-z]+)"
)
_MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
_UTC_NAMES = frozenset({"UT", "UTC", "GMT", "Z"})
"""The names by which a date can state that its zone is UTC."""


class Fields(TypedDict):
    """The fields of a mail message. One that the message does not state is None."""

    message_id: str | None
    sent: str | None
    subject: str | None


def take_in(
    dataset: Dataset,
    patch: Patch,
    *,
    source: str,
    account: str,
    known_as: str,
    original: str,
    fields: Fields,
) -> int:
    """Takes in one mail message that a source reports, and returns its entry's number.

    `original` names the kept file that holds the whole message, and `fields` is what the
    connector read from it. An entry that has fields already keeps them.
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
        patch.put("mail", entry=entry, version=VERSION, **fields)
    return entry


def read(original: bytes) -> Fields:
    """Reads the fields of a mail message from its original form in the standard format, RFC 5322.

    A field that the message does not state, or states in a way that cannot be read, is None.
    """
    end = _HEADERS_END.search(original)
    headers = original if end is None else original[: end.end()]
    message = EmailMessage()  # A message that states nothing, unless its headers can be parsed.
    if len(headers) <= _LARGEST:
        with suppress(Exception):
            message = BytesParser(policy=policy.default).parsebytes(headers, headersonly=True)
    return {
        "message_id": _attempt(_message_id, message),
        "sent": _attempt(_sent, message),
        "subject": _attempt(_subject, message),
    }


def _attempt(reader: Callable[[EmailMessage], str | None], message: EmailMessage) -> str | None:
    """Reads one field, or None when reading fails on what the message states."""
    try:
        return reader(message)
    except Exception:
        return None


def _message_id(message: EmailMessage) -> str | None:
    stated = _stated(message, "message-id")
    if stated is None:
        return None
    bracketed = re.search(r"<([^<>]*)>", stated)
    return (bracketed[1] if bracketed else stated).strip("<> ") or None


def _sent(message: EmailMessage) -> str | None:
    stated = _stated(message, "date")
    date = None if stated is None else _DATE.fullmatch(_COMMENT.sub(" ", stated).strip())
    if date is None:
        return None
    day, month, year, hour, minute, second, zone = date.groups()
    offset = _offset(zone)
    if offset is None or month.lower() not in _MONTHS:
        return None
    moment = datetime(
        _year(year),
        _MONTHS.index(month.lower()) + 1,
        int(day),
        int(hour),
        int(minute),
        int(second or 0),
        tzinfo=timezone(offset),
    )
    return timestamp(moment)


def _subject(message: EmailMessage) -> str | None:
    if _stated(message, "subject") is None:
        return None
    return str(message["subject"]).strip() or None


def _stated(message: EmailMessage, header: str) -> str | None:
    """What the first header of a name states, as it is written, on one line.

    None if the message has no such header, or the header is empty or too long to read.
    """
    for name, value in message.raw_items():
        if name.lower() == header:
            if len(value) > _LONGEST:
                return None
            text = str(value).encode("utf-8", "surrogateescape").decode("utf-8", "replace")
            return " ".join(text.split()) or None
    return None


def _year(stated: str) -> int:
    """The year a date states: two digits are 1950 to 2049, and three count from 1900."""
    year = int(stated)
    if len(stated) == 2:
        return year + (2000 if year < 50 else 1900)
    return year + 1900 if len(stated) == 3 else year


def _offset(zone: str) -> timedelta | None:
    """How far ahead of UTC a zone is, or None if it is not an offset or a name for UTC."""
    if zone[0] in "+-":
        hours, minutes = int(zone[1:3]), int(zone[3:])
        if hours > 23 or minutes > 59:
            return None
        return timedelta(hours=hours, minutes=minutes) * (-1 if zone[0] == "-" else 1)
    return timedelta(0) if zone.upper() in _UTC_NAMES else None
