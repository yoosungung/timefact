#!/bin/bash
set -e

echo "Running migrations..."
uv run alembic upgrade head

echo "Creating initial data..."
uv run python initial_data.py

echo "Database initialization completed."
