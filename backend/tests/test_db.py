from sqlalchemy import inspect

from app.db import create_database_engine, run_migrations


def test_configured_sqlite_path_takes_precedence_over_database_url(
    tmp_path, monkeypatch
):
    database_path = tmp_path / "isolated.db"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(database_path))
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql://user:password@database.example/accountable"
    )

    engine = create_database_engine()
    try:
        assert engine.dialect.name == "sqlite"
        assert engine.url.database == str(database_path)
    finally:
        engine.dispose()


def test_migrations_work_from_a_different_working_directory(tmp_path, monkeypatch):
    engine = create_database_engine(tmp_path / "working-directory.db")
    try:
        monkeypatch.chdir(tmp_path)
        run_migrations(engine)

        assert inspect(engine).has_table("organizations")
    finally:
        engine.dispose()
