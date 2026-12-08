"""Plain PostgreSQL URLs from hosting platforms use the installed psycopg 3 driver."""

import pytest
from agenticmind_api.db import normalize_database_url


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("postgresql://u:p@db.example:5432/am", "postgresql+psycopg://u:p@db.example:5432/am"),
        ("postgres://u:p@db.example/am", "postgresql+psycopg://u:p@db.example/am"),
        ("postgresql+psycopg://u:p@db.example/am", "postgresql+psycopg://u:p@db.example/am"),
        ("postgresql+psycopg2://u:p@db.example/am", "postgresql+psycopg2://u:p@db.example/am"),
        ("sqlite:////data/agenticmind.db", "sqlite:////data/agenticmind.db"),
    ],
)
def test_normalize_database_url(url: str, expected: str) -> None:
    assert normalize_database_url(url) == expected
