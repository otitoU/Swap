"""Test embedding service (fastembed model mocked; see test_real_model for a live check)."""

import os
from unittest.mock import MagicMock, patch

import numpy as np
import pytest


def _service_with_fake_model(vectors):
    model = MagicMock()
    model.embed.side_effect = lambda texts: iter(np.array(vectors[: len(texts)]))
    with patch("fastembed.TextEmbedding", return_value=model) as cls:
        from app.embeddings import EmbeddingService
        svc = EmbeddingService()
    return svc, model, cls


def test_embedding_service_initialization():
    svc, _, cls = _service_with_fake_model([[0.0] * 384])
    assert svc.dimension == 384
    assert cls.call_args.kwargs["model_name"] == "sentence-transformers/all-MiniLM-L6-v2"


def test_encode_single_text():
    svc, model, _ = _service_with_fake_model([[0.5] * 384])
    vec = svc.encode("Python programming")
    assert len(vec) == 384 and isinstance(vec[0], float)
    model.embed.assert_called_once_with(["Python programming"])


def test_encode_batch():
    svc, _, _ = _service_with_fake_model([[1.0] * 384, [2.0] * 384])
    vecs = svc.encode_batch(["a", "b"])
    assert len(vecs) == 2 and vecs[1][0] == 2.0


@pytest.mark.skipif(not os.getenv("RUN_MODEL_TESTS"), reason="set RUN_MODEL_TESTS=1 to download the real model")
def test_real_model_ranks_similar_text_higher():
    from app.embeddings import EmbeddingService
    svc = EmbeddingService()
    a, b, c = (np.array(v) for v in svc.encode_batch(
        ["I build websites with React", "web development and frontend coding", "braiding hair and hairstyling"]
    ))
    cos = lambda x, y: float(x @ y / (np.linalg.norm(x) * np.linalg.norm(y)))
    assert len(a) == 384
    assert cos(a, b) > cos(a, c)
