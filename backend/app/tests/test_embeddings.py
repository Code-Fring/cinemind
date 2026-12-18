import pytest
import numpy as np
from app.services.embeddings import EmbeddingService, EmbeddingError


class TestEmbeddingService:
    def test_cosine_similarity_identical(self):
        a = [1.0, 0.0, 0.0]
        b = [1.0, 0.0, 0.0]
        assert EmbeddingService.cosine_similarity(a, b) == 1.0

    def test_cosine_similarity_orthogonal(self):
        a = [1.0, 0.0, 0.0]
        b = [0.0, 1.0, 0.0]
        assert EmbeddingService.cosine_similarity(a, b) == 0.0

    def test_cosine_similarity_opposite(self):
        a = [1.0, 0.0, 0.0]
        b = [-1.0, 0.0, 0.0]
        assert EmbeddingService.cosine_similarity(a, b) == -1.0

    def test_cosine_similarity_empty(self):
        assert EmbeddingService.cosine_similarity([], []) == 0.0
        assert EmbeddingService.cosine_similarity([1.0], []) == 0.0

    def test_cosine_similarities_batch(self):
        query = [1.0, 0.0, 0.0]
        candidates = [
            [1.0, 0.0, 0.0],
            [0.0, 1.0, 0.0],
            [0.707, 0.707, 0.0],
        ]
        sims = EmbeddingService.cosine_similarities(query, candidates)
        assert len(sims) == 3
        assert sims[0] == 1.0
        assert sims[1] == 0.0
        assert abs(sims[2] - 0.707) < 0.01

    def test_cosine_similarities_empty(self):
        assert EmbeddingService.cosine_similarities([1.0], []) == []
        assert EmbeddingService.cosine_similarities([], [[1.0]]) == [0.0]


class TestTextProcessing:
    def test_build_movie_text(self):
        from app.services.recommender import RecommenderService
        service = RecommenderService()
        movie = {
            "title": "Test Movie",
            "overview": "A great movie about testing.",
            "genres": [{"name": "Action"}, {"name": "Sci-Fi"}],
            "credits": {
                "cast": [{"name": "Actor One"}, {"name": "Actor Two"}],
                "crew": [{"name": "Director One", "job": "Director"}],
            },
            "keywords": {"keywords": [{"name": "test"}, {"name": "action"}]},
        }
        text = service.build_movie_text(movie)
        assert "Test Movie" in text
        assert "testing" in text
        assert "Action" in text
        assert "Sci-Fi" in text
        assert "Actor One" in text
        assert "Director One" in text