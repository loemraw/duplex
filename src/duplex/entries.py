"""Entries: what sources report, kept as they came.

DATASET.md says how they are laid out.
"""

from duplex.dataset import Dataset, Patch


def take_in(
    dataset: Dataset,
    patch: Patch,
    *,
    source: str,
    account: str,
    known_as: str,
    type: str,
    original: str,
) -> int:
    """Takes in one entry that a source reports, and returns the entry's number.

    `original` names the kept file that holds the entry's original form. An entry that was taken
    in before keeps its number and stays as it is.
    """
    dataset.files.path(original)
    known = patch.rows("entry", source=source, account=account, known_as=known_as)
    if not known:
        return patch.add(
            "entry",
            source=source,
            account=account,
            known_as=known_as,
            type=type,
            original=original,
        )
    (entry,) = known
    if (entry["type"], entry["original"]) != (type, original):
        raise ValueError(f"{source} {account} {known_as}: reported before as a different entry")
    number: int = entry["id"]
    return number
