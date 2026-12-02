def test_search_matches_organizations_contacts_and_deals_case_insensitively(client):
    response = client.get("/api/search", params={"q": "nOrTh"})
    assert response.status_code == 200
    data = response.json()
    assert [item["name"] for item in data["organizations"]] == ["Northstar Analytics"]
    assert [item["name"] for item in data["deals"]] == [
        "Northstar data platform",
        "Northstar expansion",
        "Northstar forecasting",
    ]
    assert data["contacts"] == []

    contact_response = client.get("/api/search", params={"q": "AVERY"})
    assert contact_response.status_code == 200
    assert [item["name"] for item in contact_response.json()["contacts"]] == [
        "Avery Chen"
    ]


def test_search_with_blank_query_returns_empty_groups(client):
    response = client.get("/api/search", params={"q": "   "})
    assert response.status_code == 200
    assert response.json() == {
        "organizations": [],
        "contacts": [],
        "deals": [],
    }
