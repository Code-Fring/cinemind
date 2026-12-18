from fastapi import APIRouter, Depends, HTTPException
from ..core.database import get_prisma
from ..services.recommender import recommender_service
from ..services.taste import taste_service
from ..models.schemas import (
    NaturalLanguageRequest,
    NaturalLanguageResponse,
    RecommendationResponse,
    ErrorResponse,
)
from ..core.security import decode_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

router = APIRouter(prefix="/recommendations", tags=["recommendations"])
security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload.get("sub")


@router.post("/natural", response_model=NaturalLanguageResponse)
async def natural_language_recommendation(
    request: NaturalLanguageRequest,
    user_id: str = Depends(get_current_user_id),
):
    watched_ids = await taste_service.get_watched_ids(user_id)
    result = await recommender_service.natural_language_search(
        request.query,
        limit=request.limit,
        watched_movie_ids=watched_ids,
    )
    await taste_service.record_search(user_id, request.query, [r.movie.id for r in result.recommendations])
    return result


@router.get("/personalized", response_model=list[RecommendationResponse])
async def personalized_recommendations(
    limit: int = 20,
    user_id: str = Depends(get_current_user_id),
):
    return await recommender_service.get_personalized_recommendations(user_id, limit=limit)