import pytest
from unittest.mock import AsyncMock, MagicMock, patch
import httpx
from app.services.tmdb import TMDBService, TMDBError


class TestTMDBService:
    @pytest.fixture
    def tmdb_service(self):
        with patch("app.services.tmdb.get_settings") as mock_settings:
            mock_settings.return_value.tmdb_api_key = "test_key"
            mock_settings.return_value.tmdb_base_url = "https://api.test.com/3"
            mock_settings.return_value.tmdb_image_base_url = "https://image.test.com/t/p"
            service = TMDBService()
            service._client = AsyncMock()
            yield service

    @pytest.mark.asyncio
    async def test_get_image_url(self, tmdb_service):
        url = tmdb_service.get_image_url("/test/path.jpg", "w500")
        assert url == "https://image.test.com/t/p/w500/test/path.jpg"

    @pytest.mark.asyncio
    async def test_get_image_url_none(self, tmdb_service):
        url = tmdb_service.get_image_url(None)
        assert url is None

    @pytest.mark.asyncio
    async def test_search_movies_success(self, tmdb_service):
        mock_response = MagicMock()
        mock_response.json.return_value = {
            "results": [{"id": 1, "title": "Test Movie"}],
            "total_results": 1,
            "total_pages": 1,
        }
        mock_response.raise_for_status = MagicMock()
        tmdb_service._client.get.return_value = mock_response

        result = await tmdb_service.search_movies("test", page=1)
        assert result["results"][0]["title"] == "Test Movie"

    @pytest.mark.asyncio
    async def test_search_movies_error(self, tmdb_service):
        tmdb_service._client.get.side_effect = httpx.HTTPStatusError(
            "Not Found", request=MagicMock(), response=MagicMock(status_code=404)
        )
        with pytest.raises(httpx.HTTPStatusError):
            await tmdb_service.search_movies("test")

    @pytest.mark.asyncio
    async def test_get_movie_details(self, tmdb_service):
        mock_response = MagicMock()
        mock_response.json.return_value = {"id": 1, "title": "Test Movie"}
        mock_response.raise_for_status = MagicMock()
        tmdb_service._client.get.return_value = mock_response

        result = await tmdb_service.get_movie_details(1)
        assert result["title"] == "Test Movie"


class TestRecommenderTextBuilding:
    def test_build_movie_text_minimal(self):
        from app.services.recommender import RecommenderService
        service = RecommenderService()
        movie = {"title": "Minimal Movie"}
        text = service.build_movie_text(movie)
        assert text == "Minimal Movie"

    def test_build_movie_text_full(self):
        from app.services.recommender import RecommenderService
        service = RecommenderService()
        movie = {
            "title": "Full Movie",
            "overview": "A comprehensive overview.",
            "genres": [{"name": "Action"}, {"name": "Drama"}],
            "credits": {
                "cast": [{"name": "Star One"}, {"name": "Star Two"}],
                "crew": [{"name": "Dir One", "job": "Director"}],
            },
            "keywords": {"keywords": [{"name": "keyword1"}]},
        }
        text = service.build_movie_text(movie)
        assert "Full Movie" in text
        assert "comprehensive overview" in text
        assert "Action" in text
        assert "Drama" in text
        assert "Star One" in text
        assert "Dir One" in text
        assert "keyword1" in text