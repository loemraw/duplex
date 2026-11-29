.PHONY: check fix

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
