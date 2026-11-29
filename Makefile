.PHONY: check fix design web

# The port `make design` serves on.
PORT ?= 5174

# Everything CI checks. The interface's part needs `npm ci --prefix web` to have been run,
# and its browser tests need `npx playwright install chromium` run once in `web`.
check:
	uv run ruff check
	uv run ruff format --check
	uv run mypy
	uv run pytest
	npm --prefix web run check
	npm --prefix web run test
	npm --prefix web run build
	npm --prefix web run e2e

# Apply the fixes ruff can make on its own.
fix:
	uv run ruff check --fix
	uv run ruff format

# Serve the design language at http://localhost:$(PORT): the specimen page and the views
# built from it.
design:
	python3 -m http.server $(PORT) --bind 127.0.0.1 --directory design

# Run the interface at http://localhost:5174, redrawing as its files change.
web:
	npm --prefix web run dev
