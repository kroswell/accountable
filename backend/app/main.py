from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.engine import Engine

from .api import router_for
from .config import is_test_auth_enabled, supabase_publishable_key, supabase_url
from .db import create_database_engine
from .seed import initialize_database


DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"


def _dist_file(relative_path: str) -> Path | None:
    if not DIST_DIR.is_dir():
        return None
    index_file = DIST_DIR / "index.html"
    if not index_file.is_file():
        return None
    candidate = (DIST_DIR / relative_path).resolve()
    try:
        candidate.relative_to(DIST_DIR.resolve())
    except ValueError:
        return None
    if candidate.is_file():
        return candidate
    return index_file


def create_app(engine: Engine | None = None) -> FastAPI:
    database_engine = engine or create_database_engine()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        initialize_database(database_engine)
        yield
        if engine is None:
            database_engine.dispose()

    app = FastAPI(title="Accountable API", lifespan=lifespan)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/config")
    def public_config():
        return {
            "supabaseUrl": supabase_url(),
            "supabasePublishableKey": supabase_publishable_key(),
            "testAuthEnabled": is_test_auth_enabled(),
        }

    app.include_router(router_for(database_engine))

    @app.get("/", include_in_schema=False)
    def app_home():
        dist_index = _dist_file("index.html")
        if dist_index is not None:
            return FileResponse(dist_index)
        web_port = os.environ.get("ACCOUNTABLE_WEB_PORT", "5173")
        return RedirectResponse(url=f"http://127.0.0.1:{web_port}/")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        dist_target = _dist_file(full_path)
        if dist_target is not None:
            return FileResponse(dist_target)
        raise HTTPException(status_code=404, detail="Not found")

    return app


app = create_app()
