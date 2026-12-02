from datetime import datetime, timedelta, timezone
import json

from cryptography.hazmat.primitives.asymmetric import ec
import jwt
from jwt.algorithms import ECAlgorithm
import pytest

from app import auth


@pytest.fixture(scope="module")
def ec_keypair():
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_jwk = json.loads(ECAlgorithm.to_jwk(private_key.public_key()))
    public_jwk["kid"] = "test-key-1"
    public_jwk["use"] = "sig"
    public_jwk["alg"] = "ES256"
    return private_key, {"keys": [public_jwk]}


def _make_jwt(private_key, claims: dict, kid: str = "test-key-1") -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": "user-123",
        "aud": "authenticated",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=15)).timestamp()),
        **claims,
    }
    return jwt.encode(payload, private_key, algorithm="ES256", headers={"kid": kid})


def test_crm_routes_require_bearer_token(unauthenticated_client):
    routes = [
        ("GET", "/api/organizations"),
        ("POST", "/api/organizations"),
        ("GET", "/api/contacts"),
        ("GET", "/api/deals"),
        ("GET", "/api/activities"),
        ("GET", "/api/pipeline"),
        ("GET", "/api/dashboard"),
        ("GET", "/api/search?q=north"),
    ]
    for method, path in routes:
        assert unauthenticated_client.request(method, path).status_code == 401
        assert (
            unauthenticated_client.request(
                method, path, headers={"Authorization": "Basic abc"}
            ).status_code
            == 401
        )


def test_jwks_verification_and_attribution_stamping(
    unauthenticated_client, monkeypatch, ec_keypair
):
    private_key, jwks_payload = ec_keypair
    auth.clear_jwks_cache()
    monkeypatch.delenv("ACCOUNTABLE_TEST_AUTH", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return jwks_payload

    calls = 0

    def fake_get(url, timeout=5.0):
        nonlocal calls
        calls += 1
        assert url == "https://example.supabase.co/auth/v1/.well-known/jwks.json"
        return FakeResponse()

    monkeypatch.setattr(auth.httpx, "get", fake_get)

    creator_token = _make_jwt(
        private_key,
        {
            "email": "morgan@team.example",
            "user_metadata": {"full_name": "Morgan Ellis"},
        },
    )
    created = unauthenticated_client.post(
        "/api/organizations",
        headers={"Authorization": f"Bearer {creator_token}"},
        json={"name": "Beacon Labs", "industry": "Technology"},
    )
    assert created.status_code == 201
    org = created.json()
    assert org["added_by"] == "Morgan Ellis"
    assert org["updated_by"] == "Morgan Ellis"
    assert calls == 1

    editor_token = _make_jwt(
        private_key,
        {
            "sub": "user-456",
            "email": "casey@team.example",
            "user_metadata": {},
        },
    )
    updated = unauthenticated_client.put(
        f"/api/organizations/{org['id']}",
        headers={"Authorization": f"Bearer {editor_token}"},
        json={"name": "Beacon Labs Inc", "industry": "Technology"},
    )
    assert updated.status_code == 200
    assert updated.json()["added_by"] == "Morgan Ellis"
    assert updated.json()["updated_by"] == "casey@team.example"
    # Second request uses cached JWKS without another network call.
    assert calls == 1


def test_expired_or_invalid_jwt_is_rejected(
    unauthenticated_client, monkeypatch, ec_keypair
):
    private_key, jwks_payload = ec_keypair
    auth.clear_jwks_cache()
    monkeypatch.delenv("ACCOUNTABLE_TEST_AUTH", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return jwks_payload

    monkeypatch.setattr(auth.httpx, "get", lambda _url, timeout=5.0: FakeResponse())

    expired = _make_jwt(
        private_key,
        {
            "email": "morgan@team.example",
            "exp": int((datetime.now(timezone.utc) - timedelta(minutes=5)).timestamp()),
        },
    )
    assert (
        unauthenticated_client.get(
            "/api/organizations",
            headers={"Authorization": f"Bearer {expired}"},
        ).status_code
        == 401
    )
    assert (
        unauthenticated_client.get(
            "/api/organizations",
            headers={"Authorization": "Bearer not-a-jwt"},
        ).status_code
        == 401
    )


def test_client_cannot_override_attribution_fields(client):
    response = client.post(
        "/api/organizations",
        json={"name": "Spoofed Org", "added_by": "Someone Else"},
    )
    assert response.status_code == 422
