from app import main as app_main


def test_root_redirects_to_frontend_when_dist_missing(client, monkeypatch, tmp_path):
    monkeypatch.setattr(app_main, "DIST_DIR", tmp_path / "missing-dist")
    monkeypatch.setenv("ACCOUNTABLE_WEB_PORT", "5174")
    response = client.get("/", follow_redirects=False)
    assert response.status_code == 307
    assert response.headers["location"] == "http://127.0.0.1:5174/"


def test_root_and_spa_fallback_serve_built_frontend(client, monkeypatch, tmp_path):
    dist_dir = tmp_path / "dist"
    dist_dir.mkdir()
    (dist_dir / "index.html").write_text(
        "<html><body>App</body></html>", encoding="utf-8"
    )
    (dist_dir / "robots.txt").write_text("User-agent: *", encoding="utf-8")
    monkeypatch.setattr(app_main, "DIST_DIR", dist_dir)

    home = client.get("/")
    assert home.status_code == 200
    assert "App" in home.text

    spa = client.get("/deals/deal-1")
    assert spa.status_code == 200
    assert "App" in spa.text

    asset = client.get("/robots.txt")
    assert asset.status_code == 200
    assert "User-agent" in asset.text

    missing_api = client.get("/api/does-not-exist")
    assert missing_api.status_code == 404


def test_health_and_config_routes_are_public(unauthenticated_client, monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
    monkeypatch.delenv("ACCOUNTABLE_TEST_AUTH", raising=False)

    health = unauthenticated_client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}

    config = unauthenticated_client.get("/api/config")
    assert config.status_code == 200
    assert config.json() == {
        "supabaseUrl": "https://example.supabase.co",
        "supabasePublishableKey": "sb_publishable_test",
        "testAuthEnabled": False,
    }
