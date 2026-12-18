import json
import logging
from collections import Counter
from typing import Optional
from ..core.database import get_prisma
from ..models.schemas import WatchStatus, TasteProfileResponse, PreferenceResponse

logger = logging.getLogger(__name__)


class TasteService:
    async def mark_watched(
        self,
        user_id: str,
        movie_id: str,
        rating: Optional[int] = None,
        status: WatchStatus = WatchStatus.WATCHED,
        notes: Optional[str] = None,
    ) -> None:
        prisma = await get_prisma()

        existing = await prisma.watchedmovie.find_unique(
            where={"userId_movieId": {"userId": user_id, "movieId": movie_id}}
        )

        if existing:
            await prisma.watchedmovie.update(
                where={"id": existing.id},
                data={"rating": rating, "status": status, "notes": notes},
            )
        else:
            await prisma.watchedmovie.create(
                data={
                    "userId": user_id,
                    "movieId": movie_id,
                    "rating": rating,
                    "status": status,
                    "notes": notes,
                }
            )

        await self._update_preferences_from_movie(user_id, movie_id, status)

    async def remove_watched(self, user_id: str, movie_id: str) -> bool:
        prisma = await get_prisma()
        try:
            await prisma.watchedmovie.delete(
                where={"userId_movieId": {"userId": user_id, "movieId": movie_id}}
            )
            return True
        except Exception:
            return False

    async def get_watched_movies(
        self,
        user_id: str,
        status: Optional[WatchStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[dict]:
        prisma = await get_prisma()
        where = {"userId": user_id}
        if status:
            where["status"] = status

        watched = await prisma.watchedmovie.find_many(
            where=where,
            include={"movie": {"include": {"genres": {"include": {"genre": True}}}}},
            order={"watchedAt": "desc"},
            take=limit,
            skip=offset,
        )
        return [
            {
                "id": w.id,
                "movie": w.movie,
                "rating": w.rating,
                "status": w.status,
                "watched_at": w.watchedAt,
                "notes": w.notes,
            }
            for w in watched
        ]

    async def get_watched_ids(self, user_id: str) -> set[str]:
        prisma = await get_prisma()
        watched = await prisma.watchedmovie.find_many(
            where={"userId": user_id},
            select={"movieId": True},
        )
        return {w.movieId for w in watched}

    async def _update_preferences_from_movie(
        self, user_id: str, movie_id: str, status: WatchStatus
    ) -> None:
        prisma = await get_prisma()
        movie = await prisma.movie.find_unique(
            where={"id": movie_id},
            include={
                "genres": {"include": {"genre": True}},
                "cast": True,
                "crew": True,
            },
        )
        if not movie:
            return

        weight = 1.0 if status in (WatchStatus.LIKED, WatchStatus.WATCHED) else -0.5

        genres = [g.genre.name for g in movie.genres]
        for genre in genres:
            await self._increment_preference(user_id, "genres", genre, weight * 0.5)

        directors = [c.name for c in movie.crew if c.job == "Director"]
        for director in directors:
            await self._increment_preference(user_id, "directors", director, weight * 1.0)

        top_cast = [c.name for c in movie.cast[:3]]
        for actor in top_cast:
            await self._increment_preference(user_id, "actors", actor, weight * 0.7)

    async def _increment_preference(
        self, user_id: str, category: str, value: str, delta: float
    ) -> None:
        prisma = await get_prisma()
        key = f"{category}:{value}"

        existing = await prisma.preference.find_unique(
            where={"userId_key": {"userId": user_id, "key": key}}
        )

        if existing:
            new_weight = max(0.1, existing.weight + delta)
            await prisma.preference.update(
                where={"id": existing.id},
                data={"weight": new_weight, "value": json.dumps({"category": category, "value": value})},
            )
        elif delta > 0:
            await prisma.preference.create(
                data={
                    "userId": user_id,
                    "key": key,
                    "value": json.dumps({"category": category, "value": value}),
                    "weight": delta,
                }
            )

    async def get_taste_profile(self, user_id: str) -> TasteProfileResponse:
        prisma = await get_prisma()

        prefs = await prisma.preference.find_many(
            where={"userId": user_id, "weight": {"gt": 0.1}},
            order={"weight": "desc"},
        )

        preference_responses = [
            PreferenceResponse(
                key=p.key,
                value=json.loads(p.value),
                weight=p.weight,
            )
            for p in prefs
        ]

        watched = await prisma.watchedmovie.find_many(
            where={"userId": user_id},
            include={"movie": {"include": {"genres": {"include": {"genre": True}}, "cast": True, "crew": True}}},
        )

        liked_movies = [w.movie for w in watched if w.status in (WatchStatus.LIKED, WatchStatus.WATCHED) and w.movie]

        genre_counter = Counter()
        director_counter = Counter()
        actor_counter = Counter()

        for movie in liked_movies:
            for g in movie.genres:
                genre_counter[g.genre.name] += 1
            for c in movie.crew:
                if c.job == "Director":
                    director_counter[c.name] += 1
            for c in movie.cast[:3]:
                actor_counter[c.name] += 1

        return TasteProfileResponse(
            preferences=preference_responses,
            watched_count=len(watched),
            liked_genres=[g for g, _ in genre_counter.most_common(10)],
            favorite_directors=[d for d, _ in director_counter.most_common(5)],
            favorite_actors=[a for a, _ in actor_counter.most_common(5)],
        )

    async def record_search(self, user_id: str, query: str, result_ids: list[str]) -> None:
        prisma = await get_prisma()
        await prisma.search.create(
            data={
                "userId": user_id,
                "query": query,
                "results": json.dumps(result_ids),
            }
        )

    async def get_search_history(self, user_id: str, limit: int = 20) -> list[dict]:
        prisma = await get_prisma()
        searches = await prisma.search.find_many(
            where={"userId": user_id},
            order={"createdAt": "desc"},
            take=limit,
        )
        return [
            {
                "id": s.id,
                "query": s.query,
                "results": json.loads(s.results),
                "created_at": s.createdAt,
            }
            for s in searches
        ]


taste_service = TasteService()