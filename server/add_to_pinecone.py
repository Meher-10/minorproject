import os
import re
import ast
import time
from typing import List, Dict, Any
from dataclasses import dataclass

from dotenv import load_dotenv
from langchain_huggingface import HuggingFaceEmbeddings
from pinecone import Pinecone, ServerlessSpec

# ----------------------------
# Config
# ----------------------------
load_dotenv()
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY", "")
if not PINECONE_API_KEY:
    print("WARNING: PINECONE_API_KEY not set in environment variables")

DATA_PATH = "gita.txt"   # your .txt file, one list per line
INDEX_NAME = "gita"
SIMILARITY_THRESHOLD = 0.2
UPSERT_BATCH_SIZE = 100

# 768-dim multilingual model
EMBED_DIM = 768

# ----------------------------
# Pinecone init / index
# ----------------------------
pc = None
index = None
embeddings = None

if PINECONE_API_KEY:
    try:
        pc = Pinecone(api_key=PINECONE_API_KEY)

        # create if needed (use list instead of has_index for widest compatibility)
        existing = [ix.name for ix in pc.list_indexes()]
        if INDEX_NAME not in existing:
            pc.create_index(
                name=INDEX_NAME,
                dimension=EMBED_DIM,
                metric="cosine",
                spec=ServerlessSpec(cloud="aws", region="us-east-1")
            )

        # wait until ready
        while not pc.describe_index(INDEX_NAME).status["ready"]:
            time.sleep(1)

        index = pc.Index(INDEX_NAME)

        # ----------------------------
        # Embeddings (LangChain HF)
        # ----------------------------
        # normalize embeddings improves cosine similarity behavior
        embeddings = HuggingFaceEmbeddings()
    except Exception as e:
        print(f"Error initializing Pinecone: {e}")
else:
    print("Pinecone not initialized - PINECONE_API_KEY not set")

def embed_passages(texts: List[str]) -> List[List[float]]:
    """E5 likes 'passage: ' prefix for documents."""
    if embeddings is None:
        return []
    return embeddings.embed_documents([f"passage: {t}" for t in texts])

def embed_query(text: str) -> List[float]:
    """E5 likes 'query: ' prefix for queries."""
    if embeddings is None:
        return []
    return embeddings.embed_query(f"query: {text}")

# ----------------------------
# Data model & parsing
# ----------------------------
@dataclass
class SlokaRecord:
    row_id: int
    chapter_title: str
    chapter_label: str
    verse_label: str
    sanskrit: str
    hindi: str
    english: str
    telugu: str = ""

    @property
    def chapter_num(self) -> int:
        m = re.search(r"(\d+)", self.chapter_label or "")
        return int(m.group(1)) if m else -1

    @property
    def verse_num_text(self) -> str:
        m = re.search(r"(\d+(?:\.\d+)*)", self.verse_label or "")
        return m.group(1) if m else self.verse_label

    @property
    def doc_id(self) -> str:
        if self.chapter_num != -1 and self.verse_num_text:
            return f"{self.chapter_num}-{self.verse_num_text}"
        return f"row-{self.row_id}"

    def text_for_embedding(self) -> str:
        # Rich, multilingual field inclusion helps meaning search
        return "\n".join([
            f"Chapter: {self.chapter_label} ({self.chapter_title})",
            f"Verse: {self.verse_label}",
            f"English meaning: {self.english}",
            f"Hindi meaning: {self.hindi}",
            f"Telugu meaning: {self.telugu}",
            f"Sanskrit: {self.sanskrit}",
        ])

    def as_metadata(self) -> Dict[str, Any]:
        return {
            "row_id": self.row_id,
            "chapter_title": self.chapter_title,
            "chapter_label": self.chapter_label,
            "chapter_num": self.chapter_num,
            "verse_label": self.verse_label,
            "verse_num_text": self.verse_num_text,
            "sanskrit": self.sanskrit,
            "hindi": self.hindi,
            "english": self.english,
            "telugu": self.telugu,
        }

def parse_line_to_record(line: str) -> SlokaRecord:
    data = ast.literal_eval(line.strip())
    if not isinstance(data, list) or len(data) < 7:
        raise ValueError(f"Unexpected row format: {line[:120]}")
    
    telugu_text = ""
    if len(data) >= 8:
        telugu_text = str(data[7])

    return SlokaRecord(
        row_id=int(data[0]),
        chapter_title=str(data[1]),
        chapter_label=str(data[2]),
        verse_label=str(data[3]),
        sanskrit=str(data[4]),
        hindi=str(data[5]),
        english=str(data[6]),
        telugu=telugu_text,
    )

def read_records(path: str) -> List[SlokaRecord]:
    out = []
    with open(path, "r", encoding="utf-8") as f:
        for ln, line in enumerate(f, start=1):
            line = line.strip()
            if not line:
                continue
            try:
                out.append(parse_line_to_record(line))
            except Exception as e:
                print(f"[WARN] skipping line {ln}: {e}")
    return out

# ----------------------------
# Upsert
# ----------------------------
def upsert_batch(batch: List[SlokaRecord]) -> None:
    texts = [r.text_for_embedding() for r in batch]
    embs = embed_passages(texts)

    vectors = [{
        "id": r.doc_id,
        "values": vec,
        "metadata": r.as_metadata()
    } for r, vec in zip(batch, embs)]

    index.upsert(vectors=vectors)

def build_index():
    records = read_records(DATA_PATH)
    print(f"Loaded {len(records)} records")
    for i in range(0, len(records), UPSERT_BATCH_SIZE):
        chunk = records[i:i+UPSERT_BATCH_SIZE]
        upsert_batch(chunk)
        print(f"Upserted {min(i+UPSERT_BATCH_SIZE, len(records))}/{len(records)}")

# ----------------------------
# Query helper
# ----------------------------
def search_meaning(query_text: str, top_k: int = 5, threshold: float = SIMILARITY_THRESHOLD):
    if index is None or embeddings is None:
        print("Pinecone or embeddings not initialized - returning empty results")
        return []

    qvec = embed_query(query_text)
    if not qvec:
        return []

    res = index.query(
        vector=qvec,
        top_k=top_k,
        include_metadata=True
    )

    matches = []
    for m in res.get("matches", []):
        if m.get("score", 0.0) >= threshold:
            md = m["metadata"]
            matches.append({
                "score": float(m["score"]),
                "id": m["id"],
                "chapter": md.get("chapter_label"),
                "chapter_title": md.get("chapter_title"),
                "verse": md.get("verse_label"),
                "sanskrit": md.get("sanskrit"),
                "hindi": md.get("hindi"),
                "english": md.get("english"),
                "telugu": md.get("telugu", ""),
            })
    return matches

if __name__ == "__main__":
    # 1) build index once
    # build_index()

    # 2) sample search
    q = "dhritarashtra asks sanjaya"
    results = search_meaning(q, top_k=5)
    for r in results:
        print(f"\nScore {r['score']:.3f} | {r['chapter']} - {r['verse']} ({r['chapter_title']})")
        print(f"HIN: {r['sanskrit']}")
        print(f"EN: {r['english']}")
