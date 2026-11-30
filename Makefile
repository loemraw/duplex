.PHONY: check fix web design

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

# Run the interface at http://127.0.0.1:5174, redrawing as its files change.
web:
	npm --prefix web run dev

# Run the interface the same way and open the specimen page of the design language, which is
# the address /design, in a browser.
design:
	npm --prefix web run dev -- --open /design
