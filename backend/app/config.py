import os
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DATABASE_PATH = ROOT_DIR / "data" / "accountable.db"


def database_path() -> Path:
    configured_path = os.environ.get("ACCOUNTABLE_DB_PATH")
    if configured_path:
        return Path(configured_path).expanduser().resolve()
    return DEFAULT_DATABASE_PATH


def database_url() -> str | None:
    configured_url = os.environ.get("DATABASE_URL", "").strip()
    if not configured_url:
        return None
    if configured_url.startswith("postgres://"):
        return "postgresql+psycopg://" + configured_url[len("postgres://") :]
    if configured_url.startswith("postgresql://"):
        return "postgresql+psycopg://" + configured_url[len("postgresql://") :]
    return configured_url


def supabase_url() -> str:
    return os.environ.get("SUPABASE_URL", "").strip().rstrip("/")


def supabase_publishable_key() -> str:
    return os.environ.get("SUPABASE_PUBLISHABLE_KEY", "").strip()


def is_test_auth_enabled() -> bool:
    return os.environ.get("ACCOUNTABLE_TEST_AUTH", "").strip().lower() in {
        "1",
        "true",
        "yes",
    }
