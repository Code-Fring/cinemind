import httpx
import logging
import numpy as np
from typing import Optional
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from ..core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class EmbeddingError(Exception):
    pass


class EmbeddingService:
    def __init__(self):
        self.base_url = settings.ollama_base_url
        self.embedding_model = settings.ollama_embedding_model
        self.llm_model = settings.ollama_llm_model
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

    @retry(
        wait=wait_exponential(multiplier=1, min=2, max=30),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    )
    async def generate_embedding(self, text: str) -> list[float]:
        url = f"{self.base_url}/api/embeddings"
        payload = {"model": self.embedding_model, "prompt": text}
        response = await self.client.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        return data.get("embedding", [])

    @retry(
        wait=wait_exponential(multiplier=1, min=2, max=30),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    )
    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        url = f"{self.base_url}/api/embeddings"
        embeddings = []
        for text in texts:
            payload = {"model": self.embedding_model, "prompt": text}
            response = await self.client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            embeddings.append(data.get("embedding", []))
        return embeddings

    @retry(
        wait=wait_exponential(multiplier=1, min=2, max=30),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type((httpx.RequestError, httpx.HTTPStatusError)),
    )
    async def generate_query_embedding(self, query: str) -> list[float]:
        return await self.generate_embedding(query)

    async def is_available(self) -> bool:
        try:
            url = f"{self.base_url}/api/tags"
            response = await self.client.get(url, timeout=5.0)
            response.raise_for_status()
            data = response.json()
            models = [m["name"] for m in data.get("models", [])]
            return self.embedding_model in models
        except Exception as e:
            logger.warning(f"Ollama not available: {e}")
            return False

    @staticmethod
    def cosine_similarity(a: list[float], b: list[float]) -> float:
        if not a or not b:
            return 0.0
        a_np = np.array(a)
        b_np = np.array(b)
        return float(np.dot(a_np, b_np) / (np.linalg.norm(a_np) * np.linalg.norm(b_np)))

    @staticmethod
    def cosine_similarities(query: list[float], candidates: list[list[float]]) -> list[float]:
        if not query or not candidates:
            return [0.0] * len(candidates)
        query_np = np.array(query)
        candidate_np = np.array(candidates)
        query_norm = np.linalg.norm(query_np)
        if query_norm == 0:
            return [0.0] * len(candidates)
        candidate_norms = np.linalg.norm(candidate_np, axis=1)
        dots = np.dot(candidate_np, query_np)
        similarities = dots / (candidate_norms * query_norm)
        similarities = np.nan_to_num(similarities, nan=0.0, posinf=0.0, neginf=0.0)
        return similarities.tolist()


embedding_service = EmbeddingService()