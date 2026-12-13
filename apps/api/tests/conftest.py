import pytest
from app.main import app
from app.rate_limit import limiter


@pytest.fixture(autouse=True)
def reset_rate_limiter_and_overrides():
    app.dependency_overrides.clear()
    limiter.reset()
    yield
    app.dependency_overrides.clear()
