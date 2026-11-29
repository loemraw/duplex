"""Gives the test run something to collect until there is behaviour to test."""

import duplex


def test_the_package_is_installed() -> None:
    assert duplex.__name__ == "duplex"
