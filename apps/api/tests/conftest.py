import os
import tempfile
from pathlib import Path
import pytest

_tmp_db = Path(tempfile.gettempdir()) / f"zola_test_{os.getpid()}.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.as_posix()}"

from app.config import get_settings  # noqa: E402
from app.db import Base, get_engine, init_db, reset_engine  # noqa: E402
from app.main import app  # noqa: E402
from app.rate_limit import limiter  # noqa: E402


@pytest.fixture(autouse=True)
def reset_db_and_overrides():
    get_settings.cache_clear()
    reset_engine()
    init_db()
    engine = get_engine()
    if engine is not None:
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
    app.dependency_overrides.clear()
    limiter.reset()
    yield
    app.dependency_overrides.clear()
