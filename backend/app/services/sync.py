import logging
import asyncio
from typing import Optional
from ..core.database import get_prisma
from ..services.tmdb import tmdb_service
from ..services.embeddings import embedding_service

logger = logging.getLogger(__name__)


class SyncService:
    def __init__(self):
        self._semaphore = asyncio.Semaphore(5)

    async def sync_genres(self) -> int:
        prisma = await get_prisma()
        genres_data = await tmdb_service.get_genres()
        count = 0
        for genre in genres_data.get("genres", []):
            await prisma.genre.upsert(
                where={"tmdbId": genre["id"]},
                data={
                    "create": {"tmdbId": genre["id"], "name": genre["name"]},
                    "update": {"name": genre["name"]},
                },
            )
            count += 1
        logger.info(f"Synced {count} genres")
        return count

    async def sync_popular_movies(self, pages: int = 5) -> int:
        await self.sync_genres()
        prisma = await get_prisma()
        count = 0

        for page in range(1, pages + 1):
            logger.info(f"Syncing popular movies page {page}/{pages}")
            data = await tmdb_service.get_popular_movies(page)
            for movie_data in data.get("results", []):
                await self._sync_movie_detail(movie_data["id"])
                count += 1

        logger.info(f"Synced {count} popular movies")
        return count

    async def sync_top_rated_movies(self, pages: int = 3) -> int:
        await self.sync_genres()
        prisma = await get_prisma()
        count = 0

        for page in range(1, pages + 1):
            logger.info(f"Syncing top rated movies page {page}/{pages}")
            data = await tmdb_service.get_top_rated_movies(page)
            for movie_data in data.get("results", []):
                await self._sync_movie_detail(movie_data["id"])
                count += 1

        logger.info(f"Synced {count} top rated movies")
        return count

    async def _sync_movie_detail(self, tmdb_id: int) -> Optional[str]:
        prisma = await get_prisma()

        existing = await prisma.movie.find_unique(where={"tmdbId": tmdb_id})
        if existing and existing.embedding:
            return existing.id

        try:
            movie_data = await tmdb_service.get_movie_details(tmdb_id)
        except Exception as e:
            logger.warning(f"Failed to fetch movie {tmdb_id}: {e}")
            return None

        genre_ids = [g["id"] for g in movie_data.get("genres", [])]

        movie = await prisma.movie.upsert(
            where={"tmdbId": tmdb_id},
            data={
                "create": {
                    "tmdbId": tmdb_id,
                    "title": movie_data.get("title"),
                    "originalTitle": movie_data.get("original_title"),
                    "overview": movie_data.get("overview"),
                    "posterPath": movie_data.get("poster_path"),
                    "backdropPath": movie_data.get("backdrop_path"),
                    "releaseDate": movie_data.get("release_date"),
                    "runtime": movie_data.get("runtime"),
                    "voteAverage": movie_data.get("vote_average"),
                    "voteCount": movie_data.get("vote_count"),
                    "popularity": movie_data.get("popularity"),
                    "genres": {
                        "create": [
                            {"genre": {"connect": {"tmdbId": gid}}}
                            for gid in genre_ids
                        ]
                    },
                },
                "update": {
                    "title": movie_data.get("title"),
                    "originalTitle": movie_data.get("original_title"),
                    "overview": movie_data.get("overview"),
                    "posterPath": movie_data.get("poster_path"),
                    "backdropPath": movie_data.get("backdrop_path"),
                    "releaseDate": movie_data.get("release_date"),
                    "runtime": movie_data.get("runtime"),
                    "voteAverage": movie_data.get("vote_average"),
                    "voteCount": movie_data.get("vote_count"),
                    "popularity": movie_data.get("popularity"),
                    "genres": {
                        "set": [
                            {"genre": {"connect": {"tmdbId": gid}}}
                            for gid in genre_ids
                        ]
                    },
                },
            },
        )

        await self._sync_cast(movie.id, movie_data.get("credits", {}).get("cast", []))
        await self._sync_crew(movie.id, movie_data.get("credits", {}).get("crew", []))

        if not movie.embedding:
            await self._generate_and_store_embedding(movie.id, movie_data)

        return movie.id

    async def _sync_cast(self, movie_id: str, cast_data: list[dict]) -> None:
        prisma = await get_prisma()
        for idx, cast in enumerate(cast_data[:20]):
            await prisma.cast.upsert(
                where={"id": f"{movie_id}-{cast['id']}"},
                data={
                    "create": {
                        "id": f"{movie_id}-{cast['id']}",
                        "tmdbId": cast["id"],
                        "name": cast["name"],
                        "character": cast.get("character"),
                        "profilePath": cast.get("profile_path"),
                        "order": idx,
                        "movieId": movie_id,
                    },
                    "update": {
                        "name": cast["name"],
                        "character": cast.get("character"),
                        "profilePath": cast.get("profile_path"),
                        "order": idx,
                    },
                },
            )

    async def _sync_crew(self, movie_id: str, crew_data: list[dict]) -> None:
        prisma = await get_prisma()
        for crew in crew_data:
            if crew.get("job") in ("Director", "Producer", "Screenplay", "Writer", "Original Music Composer"):
                await prisma.crew.upsert(
                    where={"id": f"{movie_id}-{crew['id']}-{crew['job']}"},
                    data={
                        "create": {
                            "id": f"{movie_id}-{crew['id']}-{crew['job']}",
                            "tmdbId": crew["id"],
                            "name": crew["name"],
                            "job": crew["job"],
                            "department": crew["department"],
                            "profilePath": crew.get("profile_path"),
                            "movieId": movie_id,
                        },
                        "update": {
                            "name": crew["name"],
                            "job": crew["job"],
                            "department": crew["department"],
                            "profilePath": crew.get("profile_path"),
                        },
                    },
                )

    async def _generate_and_store_embedding(self, movie_id: str, movie_data: dict) -> None:
        async with self._semaphore:
            prisma = await get_prisma()
            text = self._build_embedding_text(movie_data)
            try:
                embedding = await embedding_service.generate_embedding(text)
                if embedding:
                    await prisma.embedding.upsert(
                        where={"movieId": movie_id},
                        data={
                            "create": {
                                "movieId": movie_id,
                                "vector": embedding,
                                "model": embedding_service.embedding_model,
                            },
                            "update": {
                                "vector": embedding,
                                "model": embedding_service.embedding_model,
                            },
                        },
                    )
            except Exception as e:
                logger.warning(f"Failed to generate embedding for movie {movie_id}: {e}")

    def _build_embedding_text(self, movie: dict) -> str:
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

    async def generate_missing_embeddings(self, batch_size: int = 50) -> int:
        prisma = await get_prisma()
        movies = await prisma.movie.find_many(
            where={"embedding": None},
            take=batch_size,
        )
        count = 0
        for movie in movies:
            movie_data = {
                "title": movie.title,
                "overview": movie.overview,
                "genres": [{"name": g.genre.name} for g in movie.genres],
                "credits": {
                    "cast": [{"name": c.name} for c in movie.cast[:5]],
                    "crew": [{"name": c.name, "job": c.job} for c in movie.crew if c.job == "Director"],
                },
                "keywords": {"keywords": []},
            }
            await self._generate_and_store_embedding(movie.id, movie_data)
            count += 1
        return count


sync_service = SyncService()