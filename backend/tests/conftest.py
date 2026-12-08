from __future__ import annotations

import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_vetsys.db"
    uploads_dir = tmp_path / "uploads"
    app = create_app(db_path=db_file, uploads_dir=uploads_dir, seed=True)
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client
