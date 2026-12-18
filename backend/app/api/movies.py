from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from ..core.database import get_prisma
from ..services.tmdb import tmdb_service
from ..services.sync import sync_service
from ..models.schemas import (
    MovieResponse,
    MovieDetailResponse,
    MovieListResponse,
    SyncMoviesRequest,
    ErrorResponse,
)
from ..core.security import decode_token
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

router = APIRouter(prefix="/movies", tags=["movies"])
security = HTTPBearer(auto_error=False)


async def get_optional_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Optional[str]:
    if not credentials:
        return None
    payload = decode_token(credentials.credentials)
    return payload.get("sub") if payload else None


def _movie_to_response(movie) -> MovieResponse:
    genres = [{"id": g.genre.tmdbId, "name": g.genre.name} for g in movie.genres]
    cast = [
        {
            "id": c.tmdbId,
            "name": c.name,
            "character": c.character,
            "profile_path": c.profilePath,
            "order": c.order,
        }
        for c in movie.cast[:10]
    ]
    crew = [
        {
            "id": c.tmdbId,
            "name": c.name,
            "job": c.job,
            "department": c.department,
            "profile_path": c.profilePath,
        }
        for c in movie.crew[:10]
    ]
    return MovieResponse(
        id=movie.id,
        tmdb_id=movie.tmdbId,
        title=movie.title,
        original_title=movie.originalTitle,
        overview=movie.overview,
        poster_path=movie.posterPath,
        backdrop_path=movie.backdropPath,
        release_date=movie.releaseDate,
        runtime=movie.runtime,
        vote_average=movie.voteAverage,
        vote_count=movie.voteCount,
        popularity=movie.popularity,
        genres=genres,
        cast=cast,
        crew=crew,
        created_at=movie.createdAt,
        updated_at=movie.updatedAt,
    )


def _movie_to_detail(movie) -> MovieDetailResponse:
    base = _movie_to_response(movie)
    return MovieDetailResponse(**base.model_dump())


@router.get("/search", response_model=MovieListResponse)
async def search_movies(
    q: str = Query(..., min_length=1, max_length=100),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    user_id: Optional[str] = Depends(get_optional_user_id),
):
    data = await tmdb_service.search_movies(q, page)
    movies = []
    for m in data.get("results", [])[:per_page]:
        existing = await (await get_prisma()).movie.find_unique(where={"tmdbId": m["id"]})
        if existing:
            movies.append(_movie_to_response(existing))
        else:
            genres = [{"id": g["id"], "name": g["name"]} for g in m.get("genre_ids", [])]
            movies.append(
                MovieResponse(
                    id=f"tmdb-{m['id']}",
                    tmdb_id=m["id"],
                    title=m.get("title", ""),
                    original_title=m.get("original_title"),
                    overview=m.get("overview"),
                    poster_path=m.get("poster_path"),
                    backdrop_path=m.get("backdrop_path"),
                    release_date=m.get("release_date"),
                    runtime=None,
                    vote_average=m.get("vote_average"),
                    vote_count=m.get("vote_count"),
                    popularity=m.get("popularity"),
                    genres=genres,
                    cast=[],
                    crew=[],
                    created_at=None,
                    updated_at=None,
                )
            )

    return MovieListResponse(
        movies=movies,
        total=data.get("total_results", 0),
        page=page,
        per_page=per_page,
        total_pages=data.get("total_pages", 0),
    )


@router.get("/{movie_id}", response_model=MovieDetailResponse)
async def get_movie(movie_id: str, user_id: Optional[str] = Depends(get_optional_user_id)):
    prisma = await get_prisma()

    if movie_id.startswith("tmdb-"):
        tmdb_id = int(movie_id.split("-")[1])
        movie = await prisma.movie.find_unique(where={"tmdbId": tmdb_id})
        if not movie:
            movie_data = await tmdb_service.get_movie_details(tmdb_id)
            movie = await sync_service._sync_movie_detail(tmdb_id)
            if movie:
                movie = await prisma.movie.find_unique(where={"id": movie})
    else:
        movie = await prisma.movie.find_unique(
            where={"id": movie_id},
            include={
                "genres": {"include": {"genre": True}},
                "cast": True,
                "crew": True,
            },
        )

    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")

    return _movie_to_detail(movie)


@router.get("/{movie_id}/recommendations", response_model=list[MovieDetailResponse])
async def get_movie_recommendations(
    movie_id: str,
    limit: int = Query(10, ge=1, le=20),
    user_id: Optional[str] = Depends(get_optional_user_id),
):
    from ..services.recommender import recommender_service

    watched_ids = set()
    if user_id:
        watched = await (await get_prisma()).watchedmovie.find_many(
            where={"userId": user_id}, select={"movieId": True}
        )
        watched_ids = {w.movieId for w in watched}

    recommendations = await recommender_service.find_similar_movies(
        movie_id, limit=limit, watched_movie_ids=watched_ids
    )
    return recommendations


@router.post("/sync", response_model=dict)
async def sync_movies(request: SyncMoviesRequest, user_id: str = Depends(get_optional_user_id)):
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    count = await sync_service.sync_popular_movies(request.pages)
    return {"synced": count, "pages": request.pages}