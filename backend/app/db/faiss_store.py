import os
import json
import numpy as np
import logging
from typing import List, Dict, Any, Tuple
from app.core.config import settings

logger = logging.getLogger("marketmind.vector_store")

# Attempt imports, catch errors gracefully for Windows
USE_LIGHTWEIGHT_RAG = os.getenv("USE_LIGHTWEIGHT_RAG", "false").lower() == "true"

HAS_FAISS = False
if not USE_LIGHTWEIGHT_RAG:
    try:
        import faiss
        HAS_FAISS = True
    except ImportError:
        logger.warning("FAISS not installed or failed to import. Using native fallback vector index.")

HAS_TRANSFORMERS = False
if not USE_LIGHTWEIGHT_RAG:
    try:
        from sentence_transformers import SentenceTransformer
        HAS_TRANSFORMERS = True
    except ImportError:
        logger.warning("sentence-transformers not installed. Using native TF-IDF vectorizer.")



class NativeFallbackEmbedder:
    """Pure-python TF-IDF semantic vectorizer for zero-dependency local runs."""
    def __init__(self):
        self.vocab = {}
        self.idf = {}
        self.fitted = False

    def fit_transform(self, texts: List[str]) -> np.ndarray:
        if not texts:
            return np.array([[]])
        
        # Word counts
        doc_counts = []
        df = {}
        for text in texts:
            words = set(self._tokenize(text))
            doc_counts.append(words)
            for w in words:
                df[w] = df.get(w, 0) + 1
                
        # Vocabulary
        self.vocab = {w: idx for idx, w in enumerate(df.keys())}
        num_docs = len(texts)
        self.idf = {w: np.log((1 + num_docs) / (1 + df[w])) + 1 for w in df}
        self.fitted = True
        
        return self.transform(texts)

    def transform(self, texts: List[str]) -> np.ndarray:
        if not self.vocab or not texts:
            return np.zeros((len(texts), 384)) # dummy embedding dim
            
        embeddings = []
        dim = len(self.vocab)
        for text in texts:
            vec = np.zeros(dim)
            words = self._tokenize(text)
            for w in words:
                if w in self.vocab:
                    idx = self.vocab[w]
                    vec[idx] += 1
            # Apply TF-IDF weighting
            for w in set(words):
                if w in self.vocab:
                    idx = self.vocab[w]
                    vec[idx] = vec[idx] * self.idf[w]
            # Normalize
            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            embeddings.append(vec)
            
        # Pad to standard 384 dimensions to match MiniLM
        out = np.zeros((len(texts), max(384, dim)))
        for i, v in enumerate(embeddings):
            out[i, :len(v)] = v
        return out[:, :384]

    def _tokenize(self, text: str) -> List[str]:
        return [w.lower() for w in text.split() if w.isalnum() and len(w) > 2]


class VectorStore:
    def __init__(self):
        self.index_path = "vector_index.bin"
        self.meta_path = "vector_metadata.json"
        self.embeddings_dim = 384
        
        # Load local Model
        self.embedder = None
        if HAS_TRANSFORMERS and not settings.OPENAI_API_KEY:
            try:
                self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
                logger.info("Loaded SentenceTransformer 'all-MiniLM-L6-v2' successfully.")
            except Exception as e:
                logger.warning("Error loading SentenceTransformer: %s. Falling back.", str(e))
                
        if self.embedder is None:
            self.embedder = NativeFallbackEmbedder()
            
        self.chunks: List[Dict[str, Any]] = []
        self.vectors: List[np.ndarray] = []
        self.faiss_index = None
        
        self.load_index()

    def load_index(self):
        """Loads index and metadata from disk if exists."""
        if os.path.exists(self.meta_path):
            try:
                with open(self.meta_path, "r") as f:
                    self.chunks = json.load(f)
            except Exception as e:
                logger.error("Failed to load metadata: %s", str(e))
                
        if HAS_FAISS and os.path.exists(self.index_path) and len(self.chunks) > 0:
            try:
                self.faiss_index = faiss.read_index(self.index_path)
                logger.info("Loaded FAISS index from disk.")
            except Exception as e:
                logger.error("Failed to load FAISS index: %s", str(e))
        elif len(self.chunks) > 0:
            # Recreate raw vectors in memory for fallback search
            try:
                texts = [c["text"] for c in self.chunks]
                if isinstance(self.embedder, NativeFallbackEmbedder):
                    self.vectors = list(self.embedder.fit_transform(texts))
                else:
                    self.vectors = list(self.embedder.encode(texts))
                logger.info("Re-embedded fallback database with %d chunks.", len(self.chunks))
            except Exception as e:
                logger.error("Failed to load native fallback vectors: %s", str(e))

    def save_index(self):
        """Saves index and metadata to disk."""
        try:
            with open(self.meta_path, "w") as f:
                json.dump(self.chunks, f)
            
            if HAS_FAISS and self.faiss_index is not None:
                faiss.write_index(self.faiss_index, self.index_path)
            logger.info("Saved index and metadata. Total chunks: %d", len(self.chunks))
        except Exception as e:
            logger.error("Failed to save index: %s", str(e))

    def _split_markdown(self, markdown_text: str) -> List[str]:
        """Splits report markdown text into logical paragraphs/sections."""
        lines = markdown_text.split("\n")
        chunks = []
        current_chunk = []
        
        for line in lines:
            if line.strip().startswith("#"):
                if current_chunk:
                    chunks.append("\n".join(current_chunk).strip())
                    current_chunk = []
                current_chunk.append(line)
            elif not line.strip() and len(current_chunk) > 3:
                chunks.append("\n".join(current_chunk).strip())
                current_chunk = []
            elif line.strip():
                current_chunk.append(line)
                
        if current_chunk:
            chunks.append("\n".join(current_chunk).strip())
            
        # Filter empty chunks
        return [c for c in chunks if len(c) > 20]

    def add_report(self, report_id: str, ticker: str, markdown_text: str):
        """Chunk, embed, and index a newly generated report."""
        try:
            paragraphs = self._split_markdown(markdown_text)
            if not paragraphs:
                return
            
            # Embed paragraphs
            if isinstance(self.embedder, NativeFallbackEmbedder):
                if not self.embedder.fitted:
                    new_vectors = self.embedder.fit_transform(paragraphs)
                else:
                    new_vectors = self.embedder.transform(paragraphs)
            else:
                new_vectors = self.embedder.encode(paragraphs)
                
            start_idx = len(self.chunks)
            for idx, p in enumerate(paragraphs):
                self.chunks.append({
                    "id": f"{report_id}_{idx}",
                    "report_id": report_id,
                    "ticker": ticker,
                    "text": p
                })
                
            if HAS_FAISS:
                # Convert vectors to float32
                new_vectors_f32 = np.array(new_vectors).astype("float32")
                if self.faiss_index is None:
                    self.faiss_index = faiss.IndexFlatL2(self.embeddings_dim)
                self.faiss_index.add(new_vectors_f32)
            else:
                for vec in new_vectors:
                    self.vectors.append(vec)
                    
            self.save_index()
            logger.info("Successfully indexed report %s for ticker %s.", report_id, ticker)
        except Exception as e:
            logger.error("Failed to add report to vector store: %s", str(e))

    def search(self, query: str, k: int = 4) -> List[Dict[str, Any]]:
        """Queries the vector store and returns relevant chunks."""
        if not self.chunks:
            return []
            
        try:
            # Embed query
            if isinstance(self.embedder, NativeFallbackEmbedder):
                query_vector = self.embedder.transform([query])[0]
            else:
                query_vector = self.embedder.encode([query])[0]
                
            if HAS_FAISS and self.faiss_index is not None:
                query_vector_f32 = np.array([query_vector]).astype("float32")
                distances, indices = self.faiss_index.search(query_vector_f32, min(k, len(self.chunks)))
                
                results = []
                for dist, idx in zip(distances[0], indices[0]):
                    if idx >= 0 and idx < len(self.chunks):
                        chunk = self.chunks[idx].copy()
                        chunk["score"] = float(1.0 / (1.0 + dist)) # Normalized similarity score
                        results.append(chunk)
                return results
            else:
                # Math manual cosine similarity fallback
                results = []
                q_norm = np.linalg.norm(query_vector)
                if q_norm == 0:
                    return self.chunks[:k]
                    
                for idx, vec in enumerate(self.vectors):
                    v_norm = np.linalg.norm(vec)
                    if v_norm == 0:
                        sim = 0
                    else:
                        sim = np.dot(query_vector, vec) / (q_norm * v_norm)
                    results.append((sim, self.chunks[idx]))
                    
                results.sort(key=lambda x: x[0], reverse=True)
                out = []
                for sim, chunk in results[:k]:
                    c = chunk.copy()
                    c["score"] = float(sim)
                    out.append(c)
                return out
        except Exception as e:
            logger.error("Error searching vector store: %s", str(e))
            return self.chunks[:k]

vector_store = VectorStore()
