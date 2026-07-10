"""Route tests for POST /psychology/logs and GET /psychology/score."""

from __future__ import annotations

from uuid import uuid4

import pytest

from src.apps.api.routes.psychology import _get_repo


class FakePsychRepo:
    def __init__(self):
        self.rows = []

    async def insert_log(self, user_id, *, emotion, flag=None, order_ids=None,
                         emotion_score=None, notes=None):
        row = {
            "id": str(uuid4()), "emotion": emotion, "flag": flag,
            "emotion_score": emotion_score, "overridden": False,
            "created_at": "2026-07-04T00:00:00+00:00",
        }
        self.rows.append({**row, "user_id": str(user_id)})
        return row

    async def list_flags(self, user_id, *, limit=100):
        return [r for r in self.rows if r["flag"]]

    async def latest_emotion(self, user_id):
        return self.rows[-1]["emotion"] if self.rows else None


def _override(app, repo):
    app.dependency_overrides[_get_repo] = lambda: repo


@pytest.mark.asyncio
async def test_post_log_persists_and_maps_emotion_score(test_app, async_client, auth_headers):
    repo = FakePsychRepo()
    _override(test_app, repo)
    resp = await async_client.post(
        "/api/v1/psychology/logs",
        json={"emotion": "greedy", "flag": "fomo"},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["emotion"] == "greedy"
    assert body["emotion_score"] == 0.90


@pytest.mark.asyncio
async def test_score_empty_state_neutral_default(test_app, async_client, auth_headers):
    _override(test_app, FakePsychRepo())
    resp = await async_client.get("/api/v1/psychology/score", headers=auth_headers)
    assert resp.status_code == 200
    body = resp.json()
    assert body["state"] == "empty"
    assert body["score"] == 75


@pytest.mark.asyncio
async def test_score_drops_after_flags(test_app, async_client, auth_headers):
    repo = FakePsychRepo()
    _override(test_app, repo)
    await async_client.post("/api/v1/psychology/logs",
                            json={"emotion": "greedy", "flag": "fomo"}, headers=auth_headers)
    await async_client.post("/api/v1/psychology/logs",
                            json={"emotion": "frustrated", "flag": "revenge"}, headers=auth_headers)
    resp = await async_client.get("/api/v1/psychology/score", headers=auth_headers)
    body = resp.json()
    assert body["state"] == "scored"
    assert body["score"] == 100 - 12 - 15  # fomo + revenge penalties
    assert body["flags"] == {"fomo": 1, "revenge": 1}


@pytest.mark.asyncio
async def test_score_requires_auth(async_client):
    resp = await async_client.get("/api/v1/psychology/score")
    assert resp.status_code == 401
