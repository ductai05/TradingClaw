"""Psychology-log ingest + Psychology Score routes (RiskGuard use-case 2)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from src.apps.dependencies.auth import get_current_user
from src.apps.repositories.psychology_repository import PsychologyRepository
from src.apps.schemas.psychology import (
    PsychologyLogCreate,
    PsychologyLogRecord,
    PsychologyScoreResponse,
)
from src.ml.features import EMOTION_RISK

router = APIRouter(prefix="/psychology", tags=["Psychology"])

# Score penalties per recent flag (Psychology Score starts at 100).
_FLAG_PENALTY = {"fomo": 12, "revenge": 15, "behavioral": 8}
_EMPTY_SCORE = 75  # neutral default for a brand-new user with no history


def _get_repo(request: Request) -> PsychologyRepository:
    repo = getattr(request.app.state, "psychology_repository", None)
    if repo is not None:
        return repo
    from src.apps.dependencies.supabase import get_supabase_client

    repo = PsychologyRepository(get_supabase_client())
    request.app.state.psychology_repository = repo
    return repo


@router.post(
    "/logs",
    response_model=PsychologyLogRecord,
    status_code=201,
    summary="Sync a journal emotion / flag to the server",
)
async def create_psychology_log(
    payload: PsychologyLogCreate,
    user_id=Depends(get_current_user),
    repo: PsychologyRepository = Depends(_get_repo),
) -> PsychologyLogRecord:
    """Persist one emotion / flag row so the server can read emotion state."""
    emotion_score = EMOTION_RISK.get(payload.emotion, 0.10)
    row = await repo.insert_log(
        user_id,
        emotion=payload.emotion,
        flag=payload.flag,
        order_ids=payload.order_ids,
        emotion_score=emotion_score,
        notes=payload.notes,
    )
    return PsychologyLogRecord(**row)


@router.get(
    "/score",
    response_model=PsychologyScoreResponse,
    summary="Get the current user's Psychology Score",
)
async def get_psychology_score(
    user_id=Depends(get_current_user),
    repo: PsychologyRepository = Depends(_get_repo),
) -> PsychologyScoreResponse:
    """Compute a 0-100 behavioral health score from recent flags."""
    flags = await repo.list_flags(user_id, limit=100)
    latest_emotion = await repo.latest_emotion(user_id)

    if not flags and latest_emotion is None:
        return PsychologyScoreResponse(score=_EMPTY_SCORE, state="empty")

    counts: dict[str, int] = {}
    penalty = 0
    for row in flags:
        flag = row.get("flag")
        if not flag:
            continue
        counts[flag] = counts.get(flag, 0) + 1
        penalty += _FLAG_PENALTY.get(flag, 8)

    score = max(0, min(100, 100 - penalty))
    return PsychologyScoreResponse(
        score=score,
        state="scored",
        flags=counts,
        latest_emotion=latest_emotion,
    )
