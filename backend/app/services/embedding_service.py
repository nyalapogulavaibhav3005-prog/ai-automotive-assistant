"""Memory-conscious, lazy-loaded sentence embedding service.

The embedding model is intentionally imported and initialized only when an
embedding is first requested. This keeps API startup lightweight on small
containers such as Render's free instance.
"""
import os
from functools import lru_cache
from threading import Lock

from app.core.config import settings

# Limit native numerical-library thread pools before importing PyTorch.
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

_model_lock = Lock()


@lru_cache(maxsize=1)
def get_model():
    """Load one CPU model instance on first use, then reuse it."""
    with _model_lock:
        # Importing sentence_transformers also imports PyTorch, so keep this
        # inside the function rather than at application startup.
        import torch
        from sentence_transformers import SentenceTransformer

        torch.set_num_threads(1)
        model = SentenceTransformer(settings.embedding_model, device="cpu")
        # Shorter input sequences reduce inference-time memory on small instances.
        model.max_seq_length = 256
        model.eval()
        return model


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []

    model = get_model()
    # Small batches reduce peak temporary memory during PDF ingestion.
    vectors = model.encode(
        texts,
        batch_size=1,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=False,
    )
    return vectors.tolist()
