"""Low-memory ONNX sentence embeddings for small CPU-only deployments.

Uses the quantized ONNX export of all-MiniLM-L6-v2 and performs the
Sentence-Transformers mean pooling + L2 normalization in NumPy. The resulting
vectors remain 384-dimensional, matching the PostgreSQL pgvector column.
"""
import os
import shutil
import tempfile
import urllib.request
from functools import lru_cache
from threading import Lock

_model_lock = Lock()

_MODEL_URL = (
    "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/"
    "onnx/model_quantized.onnx"
)
_TOKENIZER_URL = (
    "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/tokenizer.json"
)
_CACHE_DIR = os.path.join(tempfile.gettempdir(), "hyundai-embedding-model")


def _download_if_missing(url: str, filename: str) -> str:
    """Download a model asset once, streaming it to disk instead of RAM."""
    os.makedirs(_CACHE_DIR, exist_ok=True)
    path = os.path.join(_CACHE_DIR, filename)
    if os.path.isfile(path) and os.path.getsize(path) > 0:
        return path

    temporary_path = path + ".download"
    request = urllib.request.Request(url, headers={"User-Agent": "Hyundai-AI-Assistant/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            with open(temporary_path, "wb") as destination:
                shutil.copyfileobj(response, destination, length=1024 * 1024)
        os.replace(temporary_path, path)
    finally:
        if os.path.exists(temporary_path):
            os.remove(temporary_path)
    return path


@lru_cache(maxsize=1)
def get_model():
    """Load one quantized CPU ONNX session and tokenizer on first use."""
    with _model_lock:
        import onnxruntime as ort
        from tokenizers import Tokenizer

        model_path = _download_if_missing(_MODEL_URL, "model_quantized.onnx")
        tokenizer_path = _download_if_missing(_TOKENIZER_URL, "tokenizer.json")

        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
        options.enable_cpu_mem_arena = False
        options.enable_mem_pattern = False

        session = ort.InferenceSession(
            model_path,
            sess_options=options,
            providers=["CPUExecutionProvider"],
        )
        tokenizer = Tokenizer.from_file(tokenizer_path)
        tokenizer.enable_truncation(max_length=256)
        return session, tokenizer


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Create normalized 384-dimensional vectors one text at a time."""
    if not texts:
        return []

    import numpy as np

    session, tokenizer = get_model()
    input_names = {item.name for item in session.get_inputs()}
    vectors: list[list[float]] = []

    # Sequential inference keeps peak memory independent of PDF chunk count.
    for text in texts:
        encoded = tokenizer.encode(text)
        feeds = {
            "input_ids": np.asarray([encoded.ids], dtype=np.int64),
            "attention_mask": np.asarray([encoded.attention_mask], dtype=np.int64),
        }
        if "token_type_ids" in input_names:
            feeds["token_type_ids"] = np.asarray([encoded.type_ids], dtype=np.int64)

        model_outputs = session.run(None, {name: value for name, value in feeds.items() if name in input_names})
        token_embeddings = model_outputs[0]
        mask = feeds["attention_mask"].astype(np.float32)[..., None]
        pooled = (token_embeddings * mask).sum(axis=1) / np.maximum(mask.sum(axis=1), 1e-9)
        norms = np.linalg.norm(pooled, axis=1, keepdims=True)
        normalized = pooled / np.maximum(norms, 1e-12)
        vectors.append(normalized[0].astype(np.float32).tolist())

    return vectors
