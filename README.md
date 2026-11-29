# duplex

One place to see everything that comes into my life, understand it, and act on it: mail,
messages and every other personal data stream, kept as one dataset on my own hardware.

> duplex is being built in small pieces. [`VISION.md`](VISION.md) says what it is to become.

[`DATASET.md`](DATASET.md) says how the dataset is laid out and how to read it.

## Development

duplex is written in Python and managed with [uv](https://docs.astral.sh/uv/).

- `make check` runs everything CI runs: the linter, the type checker and the tests.
- `make fix` applies the fixes the linter can make on its own.
