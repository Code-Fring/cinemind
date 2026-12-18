from fastapi import APIRouter, Depends, HTTPException, Query
from ..core.database import get_prisma
from ..services.taste import taste_service
from ..models.schemas import (
    WatchedMovieCreate,
    WatchedMovieResponse,
    TasteProfileResponse,
    WatchStatus,
    SearchHistoryResponse,
    ErrorResponse,
)
from ..core.security import decode_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

router = APIRouter(prefix="/taste", tags=["taste"])
security = HTTPBearer()


async def get_current_user_id(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload.get("sub")


@router.get("/profile", response_model=TasteProfileResponse)
async def get_taste_profile(user_id: str = Depends(get_current_user_id)):
    return await taste_service.get_taste_profile(user_id)


@router.post("/watch", response_model=WatchedMovieResponse)
async def mark_watched(
    data: WatchedMovieCreate,
    user_id: str = Depends(get_current_user_id),
):
    await taste_service.mark_watched(
        user_id,
        data.movie_id,
        rating=data.rating,
        status=data.status,
        notes=data.notes,
    )
    prisma = await get_prisma()
    watched = await prisma.watchedmovie.find_unique(
        where={"userId_movieId": {"userId": user_id, "movieId": data.movie_id}},
        include={"movie": {"include": {"genres": {"include": {"genre": True}}}}},
    )
    if not watched:
        raise HTTPException(status_code=404, detail="Failed to mark as watched")

    movie = watched.movie
    genres = [{"id": g.genre.tmdbId, "name": g.genre.name} for g in movie.genres]
    return WatchedMovieResponse(
        id=watched.id,
        movie={
            "id": movie.id,
            "tmdb_id": movie.tmdbId,
            "title": movie.title,
            "original_title": movie.originalTitle,
            "overview": movie.overview,
            "poster_path": movie.posterPath,
            "backdrop_path": movie.backdropPath,
            "release_date": movie.releaseDate,
            "runtime": movie.runtime,
            "vote_average": movie.voteAverage,
            "vote_count": movie.voteCount,
            "popularity": movie.popularity,
            "genres": genres,
            "cast": [],
            "crew": [],
            "created_at": movie.createdAt,
            "updated_at": movie.updatedAt,
        },
        rating=watched.rating,
        status=watched.status,
        watched_at=watched.watchedAt,
        notes=watched.notes,
    )


@router.delete("/watch/{movie_id}")
async def remove_watched(movie_id: str, user_id: str = Depends(get_current_user_id)):
    success = await taste_service.remove_watched(user_id, movie_id)
    if not success:
        raise HTTPException(status_code=404, detail="Not found in watched list")
    return {"success": True}


@router.get("/watched", response_model=list[WatchedMovieResponse])
async def get_watched_movies(
    status: WatchStatus | None = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user_id: str = Depends(get_current_user_id),
):
    watched = await taste_service.get_watched_movies(user_id, status, limit, offset)
    results = []
    for w in watched:
        movie = w["movie"]
        genres = [{"id": g.genre.tmdbId, "name": g.genre.name} for g in movie.genres]
        results.append(
            WatchedMovieResponse(
                id=w["id"],
                movie={
                    "id": movie.id,
                    "tmdb_id": movie.tmdbId,
                    "title": movie.title,
                    "original_title": movie.originalTitle,
                    "overview": movie.overview,
                    "poster_path": movie.posterPath,
                    "backdrop_path": movie.backdropPath,
                    "release_date": movie.releaseDate,
                    "runtime": movie.runtime,
                    "vote_average": movie.voteAverage,
                    "vote_count": movie.voteCount,
                    "popularity": movie.popularity,
                    "genres": genres,
                    "cast": [],
                    "crew": [],
                    "created_at": movie.createdAt,
                    "updated_at": movie.updatedAt,
                },
                rating=w["rating"],
                status=w["status"],
                watched_at=w["watched_at"],
                notes=w["notes"],
            )
        )
    return results


@router.get("/history", response_model=list[SearchHistoryResponse])
async def get_search_history(
    limit: int = Query(20, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
):
    return await taste_service.get_search_history(user_id, limit)