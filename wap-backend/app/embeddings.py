"""Embedding generation with a small local model (fastembed, ONNX — no API costs)."""

from typing import List

from app.config import settings


class EmbeddingService:
    """Service for generating embeddings locally."""

    def __init__(self):
        """Load the model. The first run downloads it (~90 MB) into the cache dir."""
        from fastembed import TextEmbedding

        self.model = TextEmbedding(
            model_name=settings.embedding_model,
            cache_dir=settings.embedding_cache_dir,
        )
        self.dimension = settings.vector_dim

    def encode(self, text: str) -> List[float]:
        """Generate an embedding for one text."""
        return self.encode_batch([text])[0]

    def encode_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts."""
        return [vec.tolist() for vec in self.model.embed(texts)]


# Global instance
_embedding_service = None


def get_embedding_service() -> EmbeddingService:
    """Get or create embedding service singleton."""
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = EmbeddingService()
    return _embedding_service
