import httpx
import logging
from typing import Optional
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class TMDBError(Exception):
    pass


class TMDBService:
    def __init__(self):
        self.api_key = settings.tmdb_api_key
        self.base_url = settings.tmdb_base_url
        self.image_base_url = settings.tmdb_image_base_url
        self._client: Optional[httpx.AsyncClient] = None

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(
                timeout=30.0,
                headers={"Authorization": f"Bearer {self.api_key}"},
            )
        return self._client

    async def close(self):
        if self._client:
            await self._client.aclose()
            self._client = None

    @retry(
        wait=wait_exponential(multiplier=1, min=1, max=10),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    )
    async def _get(self, endpoint: str, params: dict | None = None) -> dict:
        url = f"{self.base_url}{endpoint}"
        default_params = {"language": "en-US"}
        if params:
            default_params.update(params)

        response = await self.client.get(url, params=default_params)
        response.raise_for_status()
        return response.json()

    def get_image_url(self, path: Optional[str], size: str = "w500") -> Optional[str]:
        if not path:
            return None
        return f"{self.image_base_url}/{size}{path}"

    async def search_movies(self, query: str, page: int = 1) -> dict:
        return await self._get("/search/movie", {"query": query, "page": page, "include_adult": "false"})

    async def get_movie_details(self, movie_id: int) -> dict:
        return await self._get(
            f"/movie/{movie_id}",
            {"append_to_response": "credits,keywords,external_ids,release_dates,videos"},
        )

    async def get_popular_movies(self, page: int = 1) -> dict:
        return await self._get("/movie/popular", {"page": page})

    async def get_top_rated_movies(self, page: int = 1) -> dict:
        return await self._get("/movie/top_rated", {"page": page})

    async def get_movie_recommendations(self, movie_id: int, page: int = 1) -> dict:
        return await self._get(f"/movie/{movie_id}/recommendations", {"page": page})

    async def get_movie_similar(self, movie_id: int, page: int = 1) -> dict:
        return await self._get(f"/movie/{movie_id}/similar", {"page": page})

    async def get_genres(self) -> dict:
        return await self._get("/genre/movie/list")

    async def discover_movies(
        self,
        with_genres: Optional[str] = None,
        with_keywords: Optional[str] = None,
        with_people: Optional[str] = None,
        sort_by: str = "popularity.desc",
        page: int = 1,
        vote_average_gte: Optional[float] = None,
        vote_count_gte: Optional[int] = None,
    ) -> dict:
        params = {"sort_by": sort_by, "page": page, "include_adult": "false"}
        if with_genres:
            params["with_genres"] = with_genres
        if with_keywords:
            params["with_keywords"] = with_keywords
        if with_people:
            params["with_people"] = with_people
        if vote_average_gte:
            params["vote_average.gte"] = vote_average_gte
        if vote_count_gte:
            params["vote_count.gte"] = vote_count_gte
        return await self._get("/discover/movie", params)


tmdb_service = TMDBService()