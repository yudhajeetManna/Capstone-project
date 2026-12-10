"""API integration tests against the fixture database."""


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_register_login_me(client):
    r = client.post("/api/auth/register", json={"full_name": "Asha", "email": "asha@example.com", "password": "secret123"})
    assert r.status_code == 201
    body = r.json()
    assert body["user"]["email"] == "asha@example.com" and body["user"]["role"] == "user"
    dup = client.post("/api/auth/register", json={"full_name": "Asha", "email": "asha@example.com", "password": "secret123"})
    assert dup.status_code == 409
    bad = client.post("/api/auth/login", json={"email": "asha@example.com", "password": "wrong-pass"})
    assert bad.status_code == 401
    ok = client.post("/api/auth/login", json={"email": "ASHA@example.com", "password": "secret123"})
    assert ok.status_code == 200
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {ok.json()['access_token']}"})
    assert me.status_code == 200 and me.json()["full_name"] == "Asha"


def test_invalid_registration_data(client):
    r = client.post("/api/auth/register", json={"full_name": "A", "email": "not-an-email", "password": "short"})
    assert r.status_code == 422


def test_unauthenticated_access_is_rejected(client, base_profile):
    assert client.get("/api/profiles/me").status_code == 401
    assert client.post("/api/recommendations", json={}).status_code == 401
    assert client.get("/api/saved-schemes").status_code == 401
    assert client.get("/api/admin/statistics", headers={"Authorization": "Bearer not.a.token"}).status_code == 401


def test_profile_crud_and_validation(client, auth, base_profile):
    assert client.get("/api/profiles/me", headers=auth).status_code == 404
    bad = client.post("/api/profiles", json={**base_profile, "age": 12, "state": "Atlantis"}, headers=auth)
    assert bad.status_code == 422
    r = client.post("/api/profiles", json=base_profile, headers=auth)
    assert r.status_code == 201, r.text
    assert r.json()["completion_percent"] > 50
    assert client.post("/api/profiles", json=base_profile, headers=auth).status_code == 409
    upd = client.put("/api/profiles/me", json={**base_profile, "age": 31, "district": ""}, headers=auth)
    assert upd.status_code == 200 and upd.json()["age"] == 31 and upd.json()["district"] is None
    assert client.get("/api/profiles/me", headers=auth).json()["age"] == 31


def test_profile_options_public(client):
    o = client.get("/api/profiles/options").json()
    assert "manufacturing" in o["sectors"] and "Kerala" in o["states"]


def test_scheme_retrieval(client):
    r = client.get("/api/schemes")
    assert r.status_code == 200 and r.json()["total"] == 7
    items = r.json()["items"]
    first = items[0]
    d = client.get(f"/api/schemes/{first['id']}")
    assert d.status_code == 200 and d.json()["official_source_url"].startswith("https://")
    assert client.get("/api/schemes/test_open_credit").json()["scheme_code"] == "test_open_credit"
    assert client.get("/api/schemes/99999").status_code == 404
    assert client.get("/api/schemes", params={"sector": "food_processing"}).json()["total"] == 4   # 1 explicit + 3 open-to-all
    assert client.get("/api/schemes", params={"q": "kerala"}).json()["total"] == 1
    cats = client.get("/api/schemes/categories").json()
    assert any(c["category"] == "credit" for c in cats["categories"])


def test_recommendation_endpoint_and_ranking(client, auth, base_profile):
    assert client.post("/api/recommendations", json={}, headers=auth).status_code == 400   # no profile yet
    client.post("/api/profiles", json=base_profile, headers=auth)
    r = client.post("/api/recommendations", json={}, headers=auth)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["id"] and body["total_schemes"] == 7
    codes = [i["scheme"]["scheme_code"] for i in body["recommended"]]
    assert "test_youth_manufacturing" in codes and "test_open_credit" in codes
    excluded = {i["scheme"]["scheme_code"]: i for i in body["not_eligible"]}
    assert {"test_state_only", "test_sc_women", "test_udyam_required", "test_closed"} <= set(excluded)
    assert excluded["test_state_only"]["explanation"]["conditions_failed"]
    scores = [i["scores"]["hybrid_score"] for i in body["recommended"]]
    assert scores == sorted(scores, reverse=True)
    assert body["eligible_count"] + body["info_required_count"] + body["not_eligible_count"] == 7
    assert "not guarantee" in body["disclaimer"]
    # explicit ad-hoc profile in the request body (age 45 → youth scheme excluded)
    r2 = client.post("/api/recommendations", json={"profile": {**base_profile, "age": 45}, "save_history": False}, headers=auth)
    assert "test_youth_manufacturing" not in [i["scheme"]["scheme_code"] for i in r2.json()["recommended"]]


def test_recommendation_history_is_private(client, auth, base_profile, user_token):
    client.post("/api/profiles", json=base_profile, headers=auth)
    rid = client.post("/api/recommendations", json={}, headers=auth).json()["id"]
    hist = client.get("/api/recommendations/history", headers=auth).json()
    assert hist and hist[0]["id"] == rid and hist[0]["top_schemes"]
    assert client.get(f"/api/recommendations/{rid}", headers=auth).status_code == 200
    other = client.post("/api/auth/register", json={"full_name": "Other", "email": "other-hist@example.com", "password": "password123"}).json()["access_token"]
    assert client.get(f"/api/recommendations/{rid}", headers={"Authorization": f"Bearer {other}"}).status_code == 404


def test_saved_schemes(client, auth):
    sid = client.get("/api/schemes/test_open_credit").json()["id"]
    assert client.get("/api/saved-schemes", headers=auth).json() == []
    assert client.post(f"/api/saved-schemes/{sid}", headers=auth).status_code == 201
    assert client.post(f"/api/saved-schemes/{sid}", headers=auth).status_code == 201   # idempotent
    saved = client.get("/api/saved-schemes", headers=auth).json()
    assert len(saved) == 1 and saved[0]["scheme"]["scheme_code"] == "test_open_credit"
    assert client.post("/api/saved-schemes/99999", headers=auth).status_code == 404
    assert client.delete(f"/api/saved-schemes/{sid}", headers=auth).status_code == 204
    assert client.delete(f"/api/saved-schemes/{sid}", headers=auth).status_code == 404


def test_feedback_and_dashboard(client, auth, base_profile):
    sid = client.get("/api/schemes/test_open_credit").json()["id"]
    r = client.post(f"/api/feedback/{sid}", json={"feedback_type": "helpful"}, headers=auth)
    assert r.status_code == 201
    assert client.post(f"/api/feedback/{sid}", json={"feedback_type": "approved"}, headers=auth).status_code == 422
    d = client.get("/api/dashboard", headers=auth).json()
    assert d["total_schemes"] == 7 and d["has_profile"] is False


def test_admin_authorisation(client, auth, admin_auth):
    assert client.get("/api/admin/statistics", headers=auth).status_code == 403
    r = client.get("/api/admin/statistics", headers=admin_auth)
    assert r.status_code == 200 and r.json()["total_schemes"] == 7
    # evaluation results are not generated in the test environment → 404 with a helpful message
    assert client.get("/api/admin/model-performance", headers=admin_auth).status_code == 404


def test_change_password_and_delete_account(client, auth):
    bad = client.put("/api/auth/password", json={"current_password": "wrong", "new_password": "newpassword123"}, headers=auth)
    assert bad.status_code == 400
    ok = client.put("/api/auth/password", json={"current_password": "password123", "new_password": "newpassword123"}, headers=auth)
    assert ok.status_code == 204
    me = client.get("/api/auth/me", headers=auth).json()
    relogin = client.post("/api/auth/login", json={"email": me["email"], "password": "newpassword123"})
    assert relogin.status_code == 200
    assert client.post("/api/feedback/1", json={"feedback_type": "report_issue", "comment": "Outdated"}, headers=auth).status_code == 201
    assert client.delete("/api/auth/me", headers=auth).status_code == 204
    assert client.get("/api/auth/me", headers=auth).status_code == 401
