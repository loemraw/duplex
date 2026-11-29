.PHONY: check fix design

# The port `make design` serves on.
PORT ?= 5174

# Everything CI checks.
check:
	uv run ruff check
	uv run ruff format --check
	uv run mypy
	uv run pytest

# Apply the fixes ruff can make on its own.
fix:
	uv run ruff check --fix
	uv run ruff format

# Serve the design language at http://localhost:$(PORT): the specimen page and the views
# built from it.
design:
	python3 -m http.server $(PORT) --bind 127.0.0.1 --directory design
