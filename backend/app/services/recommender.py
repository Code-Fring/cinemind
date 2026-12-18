import json
import logging
import httpx
from typing import Optional
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from ..core.config import get_settings
from ..services.tmdb import tmdb_service
from ..services.embeddings import embedding_service
from ..models.schemas import NaturalLanguageResponse, RecommendationResponse, MovieDetailResponse

logger = logging.getLogger(__name__)
settings = get_settings()


class RecommenderError(Exception):
    pass


class RecommenderService:
    def __init__(self):
        self._client: Optional[httpx.AsyncClient] = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=120.0)
        return self._client

    async def close(self):
        if self._client:
            await self._client.aclose()
            self._client = None

    def build_movie_text(self, movie: dict) -> str:
        parts = [movie.get("title", ""), movie.get("overview", "")]
        genres = [g.get("name", "") for g in movie.get("genres", [])]
        if genres:
            parts.append("Genres: " + ", ".join(genres))
        cast = [c.get("name", "") for c in movie.get("credits", {}).get("cast", [])[:5]]
        if cast:
            parts.append("Cast: " + ", ".join(cast))
        crew = movie.get("credits", {}).get("crew", [])
        directors = [c.get("name", "") for c in crew if c.get("job") == "Director"]
        if directors:
            parts.append("Director: " + ", ".join(directors))
        keywords = [k.get("name", "") for k in movie.get("keywords", {}).get("keywords", [])[:10]]
        if keywords:
            parts.append("Keywords: " + ", ".join(keywords))
        return " | ".join(filter(None, parts))

    @retry(
        wait=wait_exponential(multiplier=1, min=2, max=30),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    )
    async def extract_preferences_with_llm(self, query: str) -> dict:
        url = f"{settings.ollama_base_url}/api/generate"
        prompt = f"""Analyze this movie request and extract structured preferences as JSON.
Request: "{query}"

Extract these fields (use null if not mentioned):
- humour_style: (e.g., "absurdist", "witty", "slapstick", "dark", "dry", "satirical", "improvisational")
- pacing: (e.g., "fast", "slow", "measured", "action-packed", "contemplative")
- themes: array of themes (e.g., ["friendship", "redemption", "identity", "family"])
- tone: (e.g., "lighthearted", "serious", "melancholic", "uplifting", "gritty", "whimsical")
- era: (e.g., "modern", "90s", "80s", "classic", "contemporary")
- genre_preferences: array of preferred genres
- avoid: array of things to avoid (e.g., ["excessive violence", "jump scares", "cliche romance"])
- similar_to: array of specific movies/shows mentioned as reference points

Return ONLY valid JSON, no markdown, no explanation."""
        payload = {
            "model": settings.ollama_llm_model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.3},
        }
        response = await self.client.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        try:
            return json.loads(data.get("response", "{}"))
        except json.JSONDecodeError:
            logger.warning("Failed to parse LLM response as JSON")
            return {}

    async def natural_language_search(
        self,
        query: str,
        limit: int = 10,
        watched_movie_ids: Optional[set[str]] = None,
    ) -> NaturalLanguageResponse:
        prefs = await self.extract_preferences_with_llm(query)
        query_embedding = await embedding_service.generate_query_embedding(query)

        from ..core.database import get_prisma
        prisma = await get_prisma()

        movies_with_embeddings = await prisma.movie.find_many(
            where={
                "embedding": {"is_not": None},
                "id": {"not_in": list(watched_movie_ids) if watched_movie_ids else []},
            },
            include={"embedding": True, "genres": {"include": {"genre": True}}},
            take=500,
        )

        if not movies_with_embeddings:
            return NaturalLanguageResponse(
                query=query,
                extracted_preferences=prefs,
                recommendations=[],
                alternatives=[],
            )

        candidate_embeddings = [m.embedding.vector for m in movies_with_embeddings if m.embedding and m.embedding.vector]
        candidate_movies = [m for m in movies_with_embeddings if m.embedding and m.embedding.vector]

        if not candidate_embeddings:
            return NaturalLanguageResponse(
                query=query,
                extracted_preferences=prefs,
                recommendations=[],
                alternatives=[],
            )

        similarities = embedding_service.cosine_similarities(query_embedding, candidate_embeddings)

        scored_movies = list(zip(candidate_movies, similarities))
        scored_movies.sort(key=lambda x: x[1], reverse=True)

        recommendations = []
        for movie, score in scored_movies[:limit]:
            reason = self._generate_reason(movie, prefs, score)
            movie_detail = await self._movie_to_detail(movie)
            recommendations.append(
                RecommendationResponse(
                    movie=movie_detail,
                    reason=reason,
                    confidence=score,
                )
            )

        alternatives = [
            await self._movie_to_detail(m) for m, _ in scored_movies[limit : limit + 5]
        ]

        return NaturalLanguageResponse(
            query=query,
            extracted_preferences=prefs,
            recommendations=recommendations,
            alternatives=alternatives,
        )

    def _generate_reason(self, movie, prefs: dict, score: float) -> str:
        reasons = []
        if prefs.get("humour_style"):
            reasons.append(f"matches your {prefs['humour_style']} humour style")
        if prefs.get("pacing"):
            reasons.append(f"has {prefs['pacing']} pacing")
        if prefs.get("themes"):
            themes = prefs["themes"][:2]
            reasons.append(f"explores {' and '.join(themes)}")
        if prefs.get("similar_to"):
            reasons.append(f"similar to {prefs['similar_to'][0]}")
        if not reasons:
            reasons.append("semantically similar to your request")
        base = ", ".join(reasons)
        return f"{base} (similarity: {score:.0%})"

    async def _movie_to_detail(self, movie) -> MovieDetailResponse:
        genres = [{"id": g.genre.tmdbId, "name": g.genre.name} for g in movie.genres]
        return MovieDetailResponse(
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
            cast=[],
            crew=[],
            created_at=movie.createdAt,
            updated_at=movie.updatedAt,
        )

    async def find_similar_movies(
        self,
        movie_id: str,
        limit: int = 10,
        watched_movie_ids: Optional[set[str]] = None,
    ) -> list[MovieDetailResponse]:
        from ..core.database import get_prisma
        prisma = await get_prisma()

        target_movie = await prisma.movie.find_unique(
            where={"id": movie_id},
            include={"embedding": True},
        )
        if not target_movie or not target_movie.embedding:
            return []

        movies_with_embeddings = await prisma.movie.find_many(
            where={
                "embedding": {"is_not": None},
                "id": {"not_in": [movie_id] + list(watched_movie_ids or set())},
            },
            include={"embedding": True, "genres": {"include": {"genre": True}}},
            take=500,
        )

        candidate_embeddings = [m.embedding.vector for m in movies_with_embeddings if m.embedding and m.embedding.vector]
        candidate_movies = [m for m in movies_with_embeddings if m.embedding and m.embedding.vector]

        if not candidate_embeddings:
            return []

        similarities = embedding_service.cosine_similarities(target_movie.embedding.vector, candidate_embeddings)

        scored_movies = list(zip(candidate_movies, similarities))
        scored_movies.sort(key=lambda x: x[1], reverse=True)

        return [
            await self._movie_to_detail(m) for m, _ in scored_movies[:limit]
        ]

    async def get_personalized_recommendations(
        self,
        user_id: str,
        limit: int = 20,
    ) -> list[RecommendationResponse]:
        from ..core.database import get_prisma
        prisma = await get_prisma()

        liked_movies = await prisma.watchedmovie.find_many(
            where={"userId": user_id, "status": {"in": ["LIKED", "WATCHED"]}},
            include={"movie": {"include": {"embedding": True, "genres": {"include": {"genre": True}}}}},
            take=50,
        )

        watched_ids = {wm.movieId for wm in await prisma.watchedmovie.find_many(
            where={"userId": user_id},
            select={"movieId": True},
        )}

        if not liked_movies:
            return []

        liked_with_embeddings = [wm.movie for wm in liked_movies if wm.movie.embedding and wm.movie.embedding.vector]
        if not liked_with_embeddings:
            return []

        all_movies = await prisma.movie.find_many(
            where={
                "embedding": {"is_not": None},
                "id": {"not_in": list(watched_ids)},
            },
            include={"embedding": True, "genres": {"include": {"genre": True}}},
            take=500,
        )

        candidate_movies = [m for m in all_movies if m.embedding and m.embedding.vector]
        candidate_embeddings = [m.embedding.vector for m in candidate_movies]

        if not candidate_embeddings:
            return []

        avg_embedding = np.mean([m.embedding.vector for m in liked_with_embeddings], axis=0).tolist()

        similarities = embedding_service.cosine_similarities(avg_embedding, candidate_embeddings)

        scored_movies = list(zip(candidate_movies, similarities))
        scored_movies.sort(key=lambda x: x[1], reverse=True)

        recommendations = []
        for movie, score in scored_movies[:limit]:
            reason = "Based on your watched and liked movies"
            movie_detail = await self._movie_to_detail(movie)
            recommendations.append(
                RecommendationResponse(
                    movie=movie_detail,
                    reason=reason,
                    confidence=score,
                )
            )

        return recommendations


import numpy as np

recommender_service = RecommenderService()