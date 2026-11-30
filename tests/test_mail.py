"""Tests of mail: reading a message's fields and taking a message in."""

from collections.abc import Iterator
from datetime import UTC, datetime
from email.message import EmailMessage
from email.parser import BytesParser
from pathlib import Path
from typing import Any

import pytest

from duplex import entries, mail
from duplex.dataset import By, Dataset

START = datetime(2026, 11, 28, 12, tzinfo=UTC)

MESSAGE = (
    b"Message-ID: <trip-42@example.com>\r\n"
    b"Date: Sat, 28 Nov 2026 14:21:03 -0500\r\n"
    b"Subject: Your flight to Lisbon\r\n"
    b"\r\n"
    b"See you at the gate.\r\n"
)

NOTHING = {"message_id": None, "sent": None, "subject": None}


@pytest.fixture
def dataset(tmp_path: Path) -> Iterator[Dataset]:
    dataset = Dataset(tmp_path, now=lambda: START)
    yield dataset
    dataset.close()


def take(dataset: Dataset, content: bytes = MESSAGE) -> int:
    """Keeps a message, reads its fields and takes it in, in a patch of its own."""
    original = dataset.files.keep(content)
    with dataset.patch(By.connector("demo")) as patch:
        return mail.take_in(
            dataset,
            patch,
            source="demo",
            account="ada@example.com",
            known_as="m1",
            original=original,
            fields=mail.read(content),
        )


def test_a_messages_fields_are_read_from_its_headers() -> None:
    assert mail.read(MESSAGE) == {
        "message_id": "trip-42@example.com",
        "sent": "2026-11-28T19:21:03.000Z",
        "subject": "Your flight to Lisbon",
    }


@pytest.mark.parametrize(
    ("headers", "subject"),
    [
        (b"Subject: =?utf-8?b?R3LDvMOfZQ==?= =?iso-8859-1?q?_caf=E9?=", "Grüße café"),
        ("Subject: Grüße aus Köln".encode(), "Grüße aus Köln"),
        (b"Subject: one\r\n two", "one two"),
        (b"Subject: first\r\nSubject: second", "first"),
        (b"Subject: caf\xe9", "caf\ufffd"),
        (b"Subject:", None),
        (b"Subject:    ", None),
        (b"Date: Sat, 28 Nov 2026 14:21:03 +0000", None),
        (b"Subject: hi   ", "hi"),
        (b"Subject: " + b"a" * 10_000, "a" * 10_000),
        (b"Subject: " + b"a" * 10_001, None),
    ],
)
def test_a_subject_is_read_as_text(headers: bytes, subject: str | None) -> None:
    message = headers + b"\r\n\r\nhello\r\n"
    assert mail.read(message)["subject"] == subject


@pytest.mark.parametrize(
    ("date", "sent"),
    [
        (b"Sat, 28 Nov 2026 14:21:03 -0500", "2026-11-28T19:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 +0000", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 -0000", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03", None),
        (b"28 Nov 26 14:21 GMT", "2026-11-28T14:21:00.000Z"),
        (b"yesterday at noon", None),
        (b"", None),
        (b"Fri, 31 Dec 9999 23:59:59 -1200", None),
        (b"Sat, 28 Nov 2026 14:21:03 -0500 (EST)", "2026-11-28T19:21:03.000Z"),
        (b"Sat, 28 Nov 2026\r\n 14:21:03 -0500", "2026-11-28T19:21:03.000Z"),
        (b"28 nov 2026 14:21:03 gmt", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 UTC", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 +0530", "2026-11-28T08:51:03.000Z"),
        (b"28 Nov 68 14:21 GMT", "1968-11-28T14:21:00.000Z"),
        (b"Sat, 1 Jan 100 00:00:00 -0500", "2000-01-01T05:00:00.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 +05:30", None),
        (b"Tue, 10 Mar 2026 10:23:45 GMT+01:00", None),
        (b"Sat, 28 Nov 2026 2:21:03 PM -0500", None),
        (b"Sat, 28 Nov 2026 14:21:03 +05", None),
        (b"Sat, 28 Nov 2026 14:21:03 +0099", None),
        (b"Sat, 28 Nov 2026 14:21:03 +2400", None),
        (b"Sat, 28 Nov 2026 14:21:03 CEST", None),
        (b"Mon Jan  3 10:00:00 CET 2005", None),
        (b"Sat, 31 Feb 2026 14:21:03 +0000", None),
        (b"Sat, 28 Nov 2026 14:21:60 +0000", None),
        (b"Sat, 28 Foo 2026 14:21:03 +0000", None),
        (b"Sat, 28 Nov 2026 14:21:03 +0000 " + b"(x)" * 4_000, None),
        (b"Sat, 28 Nov 2026 14:21:03 UT", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 ut", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 Z", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 GMT", "2026-11-28T14:21:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 EST", None),
        (b"Sat, 28 Nov 2026 14:21:03 EDT", None),
        (b"Sat, 28 Nov 2026 14:21:03 CST", None),
        (b"Sat, 28 Nov 2026 14:21:03 PDT", None),
        (b"Sat, 28 Nov 2026 14:21:03 CET", None),
        (b"Sat, 28 Nov 2026 14:21:03 -0330", "2026-11-28T17:51:03.000Z"),
        (b"Sat, 28 Nov 2026 14:21:03 +1400", "2026-11-28T00:21:03.000Z"),
        (b"28 Nov 50 14:21 GMT", "1950-11-28T14:21:00.000Z"),
        (b"28 Nov 49 14:21 GMT", "2049-11-28T14:21:00.000Z"),
    ],
)
def test_the_time_a_message_was_sent_is_read_in_utc(date: bytes, sent: str | None) -> None:
    message = b"Date: " + date + b"\r\n\r\nhello\r\n"
    assert mail.read(message)["sent"] == sent


def test_a_message_without_a_date_has_no_sent_time() -> None:
    assert mail.read(b"Subject: hello\r\n\r\n")["sent"] is None


@pytest.mark.parametrize(
    ("stated", "message_id"),
    [
        (b"<a1@example.com>", "a1@example.com"),
        (b"a1@example.com", "a1@example.com"),
        (b"<a1@example.com> (sent by hand)", "a1@example.com"),
        (b"   <a1@example.com>  ", "a1@example.com"),
        (b"<>", None),
        (b"", None),
        (b"<abc@example.com:8080>", "abc@example.com:8080"),
        (b"<abc@def@example.com>", "abc@def@example.com"),
        (b"<a b@example.com>", "a b@example.com"),
        (b"<abc,def@example.com>", "abc,def@example.com"),
        (b"<abc@example.com", "abc@example.com"),
        (b"abc@example.com>", "abc@example.com"),
        (b"<  abc@example.com  >", "abc@example.com"),
        (b"<abc@\r\n example.com>", "abc@ example.com"),
        (b"<", None),
        (b"abc   ", "abc"),
        (b"<a@b.example> (see <c@d.example>)", "a@b.example"),
        (b"<caf\xe9@example.com>", "caf\ufffd@example.com"),
        ("<grüße@example.com>".encode(), "grüße@example.com"),
        (b"<" + b"a." * 50_000 + b"@b.example>", None),
    ],
)
def test_a_message_id_is_read_without_its_angle_brackets(
    stated: bytes, message_id: str | None
) -> None:
    message = b"Message-ID: " + stated + b"\r\n\r\nhello\r\n"
    assert mail.read(message)["message_id"] == message_id


@pytest.mark.parametrize("original", [b"", b"\r\njust a body", bytes(range(256))])
def test_a_message_that_states_nothing_has_no_fields(original: bytes) -> None:
    assert mail.read(original) == NOTHING


def test_the_first_of_two_headers_of_one_name_is_read() -> None:
    twice = (
        b"Date: Sat, 28 Nov 2026 14:21:03 +0000\r\n"
        b"Date: Sun, 29 Nov 2026 14:21:03 +0000\r\n"
        b"Message-ID: <first@example.com>\r\n"
        b"Message-ID: <second@example.com>\r\n"
        b"\r\n"
    )
    assert mail.read(twice) == {
        "message_id": "first@example.com",
        "sent": "2026-11-28T14:21:03.000Z",
        "subject": None,
    }


def test_only_the_headers_of_a_message_are_parsed(monkeypatch: pytest.MonkeyPatch) -> None:
    parsed: list[int] = []
    parsebytes = BytesParser.parsebytes

    def record(self: BytesParser[EmailMessage], text: bytes, headersonly: bool = False) -> Any:
        parsed.append(len(text))
        return parsebytes(self, text, headersonly=headersonly)

    monkeypatch.setattr(BytesParser, "parsebytes", record)
    headers = MESSAGE[: MESSAGE.index(b"\r\n\r\n") + 4]
    assert mail.read(MESSAGE + b"x" * 1_000_000)["subject"] == "Your flight to Lisbon"
    assert parsed == [len(headers)]


def test_headers_that_take_more_than_a_million_bytes_are_left_unread() -> None:
    headers = MESSAGE[: MESSAGE.index(b"\r\n\r\n")]
    padding = b"\r\nX-Padding: " + b"x" * 990_000
    assert mail.read(headers + padding + b"\r\n\r\nhello")["subject"] == "Your flight to Lisbon"
    assert mail.read(headers + padding + padding + b"\r\n\r\nhello") == NOTHING


def test_a_message_with_bare_line_feeds_is_read() -> None:
    assert mail.read(MESSAGE.replace(b"\r\n", b"\n")) == {
        "message_id": "trip-42@example.com",
        "sent": "2026-11-28T19:21:03.000Z",
        "subject": "Your flight to Lisbon",
    }


def test_a_field_that_cannot_be_read_leaves_the_others_as_read() -> None:
    original = b"Date: Fri, 31 Dec 9999 23:59:59 -1200\r\nSubject: Still here\r\n\r\n"
    assert mail.read(original) == {"message_id": None, "sent": None, "subject": "Still here"}


def test_a_message_the_parser_fails_on_has_no_fields(monkeypatch: pytest.MonkeyPatch) -> None:
    def fail(*_: object, **__: object) -> None:
        raise RuntimeError("the parser failed")

    monkeypatch.setattr(BytesParser, "parsebytes", fail)
    assert mail.read(MESSAGE) == NOTHING


def test_a_message_is_taken_in_as_an_entry_with_its_fields(dataset: Dataset) -> None:
    assert take(dataset) == 1
    (entry,) = dataset.snapshot().rows("entry")
    assert (entry["id"], entry["type"], entry["original"]) == (
        1,
        "mail",
        dataset.files.keep(MESSAGE),
    )
    (row,) = dataset.snapshot().rows("mail")
    assert dict(row) == {
        "entry": 1,
        "version": 1,
        "message_id": "trip-42@example.com",
        "sent": "2026-11-28T19:21:03.000Z",
        "subject": "Your flight to Lisbon",
        "since": 1,
        "until": None,
    }
    assert dataset.snapshot().patch == 1


def test_the_fields_written_are_the_ones_reported(dataset: Dataset) -> None:
    original = dataset.files.keep(MESSAGE)
    with dataset.patch(By.connector("demo")) as patch:
        mail.take_in(
            dataset,
            patch,
            source="demo",
            account="ada@example.com",
            known_as="m1",
            original=original,
            fields={"message_id": None, "sent": None, "subject": "As reported"},
        )
    (row,) = dataset.snapshot().rows("mail")
    assert (row["message_id"], row["sent"], row["subject"]) == (None, None, "As reported")


def test_a_message_reported_again_is_taken_in_once(dataset: Dataset) -> None:
    assert take(dataset) == 1
    assert take(dataset) == 1
    assert len(dataset.snapshot().rows("mail")) == 1
    assert dataset.snapshot().patch == 1


def test_a_message_that_cannot_be_read_is_still_taken_in(dataset: Dataset) -> None:
    assert take(dataset, bytes(range(256))) == 1
    assert len(dataset.snapshot().rows("entry")) == 1
    (row,) = dataset.snapshot().rows("mail")
    assert dict(row) == {"entry": 1, "version": 1, **NOTHING, "since": 1, "until": None}


def test_fields_are_written_for_an_entry_taken_in_without_them(dataset: Dataset) -> None:
    original = dataset.files.keep(MESSAGE)
    with dataset.patch(By.connector("demo")) as patch:
        entries.take_in(
            dataset,
            patch,
            source="demo",
            account="ada@example.com",
            known_as="m1",
            type="mail",
            original=original,
        )
    assert dataset.snapshot().rows("mail") == []
    assert take(dataset) == 1
    (row,) = dataset.snapshot().rows("mail")
    assert (row["entry"], row["subject"], row["since"]) == (1, "Your flight to Lisbon", 2)
    (entry,) = dataset.snapshot().rows("entry")
    assert entry["since"] == 1


def test_fields_that_were_written_before_stay_as_they_are(dataset: Dataset) -> None:
    original = dataset.files.keep(MESSAGE)
    with dataset.patch(By.connector("demo")) as patch:
        entries.take_in(
            dataset,
            patch,
            source="demo",
            account="ada@example.com",
            known_as="m1",
            type="mail",
            original=original,
        )
        patch.put("mail", entry=1, version=1, subject="Read earlier")
    assert take(dataset) == 1
    (row,) = dataset.snapshot().rows("mail")
    assert (row["subject"], row["message_id"], row["since"]) == ("Read earlier", None, 1)
    assert dataset.snapshot().patch == 1


def test_a_known_message_reported_with_another_original_form_is_refused(dataset: Dataset) -> None:
    take(dataset)
    with pytest.raises(ValueError, match="reported before as a different entry"):
        take(dataset, MESSAGE.replace(b"Lisbon", b"Porto"))
    (row,) = dataset.snapshot().rows("mail")
    assert (row["subject"], row["since"]) == ("Your flight to Lisbon", 1)
    assert dataset.snapshot().patch == 1


def test_fields_written_under_an_earlier_version_stay_as_they_are(
    dataset: Dataset, monkeypatch: pytest.MonkeyPatch
) -> None:
    take(dataset)
    monkeypatch.setattr(mail, "VERSION", 2)
    assert take(dataset) == 1
    (row,) = dataset.snapshot().rows("mail")
    assert (row["version"], row["since"]) == (1, 1)
    assert dataset.snapshot().patch == 1
