# Voice-Enabled RAG — HH Goa 2026, Task 2

Status snapshot of the three core files in this project, what each one does, and how they
fit together. See each notebook's own markdown cells for the detailed reasoning behind
individual decisions — this file is the map, not the territory.

## Files

### `rag_chunking_strategy_documented.ipynb`
**What it is:** the experiments notebook. Documents every chunking/grouping/clustering
strategy tried, what worked, what didn't, and why — before any of it became "real" pipeline
code.

**Key decisions made here:**
- **Dataset:** `ai4bharat/IndicMSMARCO`, not the task-specified `ai4bharat/MSMARCO-XI`.
  `MSMARCO-XI` was evaluated and rejected — its per-language files are single-row-group
  parquet, which forces full in-memory materialization on read and repeatedly crashed
  free-tier Colab during ingestion testing. `IndicMSMARCO` has clean per-language configs
  and was used for the rest of the project instead.
- **Embedding model:** `paraphrase-multilingual-MiniLM-L12-v2` was tried first, rejected —
  English-only, produced incoherent clusters on Bengali/Hindi text.
- **Global k-means clustering** (Strategy D, Section 4): tried, rejected — unrelated topics
  (geology, linguistics, marine biology) landed in the same cluster with no guiding
  structure.
- **Metadata-aware grouping by `query_type`, then within-group threshold clustering**
  (Sections 6–8): the strategy that was kept. Threshold=0.75 was validated by sweeping
  `[0.6–0.85]` and checking singleton rate / intra-cluster coherence, not picked arbitrarily.

**Status:** strategy finalized and documented. Not yet wired into a live ingestion pipeline
using this exact grouping — the companion notebook currently uses a simpler ingestion
scheme (see below). Reconciling the two is an open item.

**Validated on:** Bengali only (1000 rows). Hindi is loaded but unused — extending to Hindi
and other languages is tracked as a next step, not yet done.

---

### `retreival_documented.ipynb`
**What it is:** the working implementation. Ingests `IndicMSMARCO` into a Chroma vector
store and exposes a `retrieve(query_text, lang_code=None, query_type=None, k=10)` function
that returns top-k matches by cosine similarity.

**Key decisions made here:**
- **Embedding model:** `BAAI/bge-m3` (`model2`), chosen over
  `paraphrase-multilingual-MiniLM-L12-v2` (`model1`) after side-by-side comparison —
  `bge-m3` gave better retrieval quality. `model1` stays loaded for reference but isn't
  used downstream.
- **Embedding scope:** query text only (not passage/answer). This is a deliberate, narrower
  choice than the chunking notebook's passage-based conclusion — see Section 4 of this
  notebook for the trade-off it implies (works best when incoming queries phrase similarly
  to existing dataset questions; may miss passages whose content matches a differently-worded
  query).
- **Vector DB:** Chroma, persistent local store, cosine similarity metric.

**Status:** working end to end for ingestion + retrieval across all `IndicMSMARCO` language
configs. Exports the Chroma store as a zip for sharing (see "Sharing the vector store"
below).

**Known gap vs. the chunking notebook:** this notebook's ingestion is simpler than the
chunking-strategy work — it does not yet apply the `query_type`-grouped, threshold-clustered
chunking scheme validated in `rag_chunking_strategy_documented.ipynb`. Reconciling these two
(bringing the validated chunking strategy into this notebook's actual ingestion code) is the
next real integration step.

---

### `try.py`
**What it is:** a standalone speech-to-text prototype using Sarvam AI.

**What it does:** converts a local `.mp4` voice recording to 16kHz mono WAV via `ffmpeg`,
sends it to Sarvam's `speech_to_text.transcribe` endpoint (`saaras:v3` model), prints the
transcription.

**Status:** not wired into `retreival_documented.ipynb`. Runs standalone against one
hardcoded test file. The intended integration (commented as a `TODO` at the bottom of the
script) is: take the transcript, pass it into `retrieve()` as `query_text`, closing the
voice → text → retrieval loop.

---

## How the pieces relate

```
rag_chunking_strategy_documented.ipynb    retreival_documented.ipynb         try.py
  (why: dataset + model + chunking     →    (what: working ingest +      ←  (voice input,
   strategy decisions, with evidence)        retrieve() implementation)      not yet wired in)
```

Read the chunking notebook to understand *why* the dataset and embedding model were chosen.
Read the retrieval notebook for the actual runnable pipeline. `try.py` is the not-yet-connected
front door.

## What's NOT done yet (tracked in chunking notebook's Section 10)

- Wiring `try.py`'s transcription output into `retrieve()`
- Bringing the validated chunking/clustering strategy into the actual ingestion code
  (currently `retreival_documented.ipynb` ingests without that grouping)
- Reranking step (retrieve top-3, rerank, pass single best passage to an LLM)
- Answer generation (an LLM call using retrieved context) — retrieval currently returns raw
  documents, not a generated answer
- Guardrails: similarity threshold gate, off-topic/unsafe query handling, post-hoc
  grounding/hallucination check
- Harness: structured orchestration around STT → retrieve → rerank → generate, with retries
  and error handling
- Latency measurement: P50/P70/P100 across test queries, target under 200ms end to end

## Sharing the vector store

`retreival_documented.ipynb` (Section 11) zips the persisted Chroma store for handoff:

```python
!zip -r indic_msmarco_bge_m3.zip ./chroma_store
```

To use a shared copy, unzip it so `./chroma_store/` sits at the same relative path your
script runs from, then load it with the **same embedding model** used to create it
(`BAAI/bge-m3`) — Chroma does not store which model produced the vectors, so a mismatched
model will silently return bad results rather than erroring:

```python
import chromadb
from sentence_transformers import SentenceTransformer

model2 = SentenceTransformer("BAAI/bge-m3")  # must match exactly

client = chromadb.PersistentClient(path="./chroma_store")
collection = client.get_collection(name="indic_msmarco_bge_m3")
print(collection.count())  # sanity check
```

## Security note

An HF token was hardcoded in an earlier version of `retreival.ipynb`. It has been rotated
and both notebooks now load credentials via `.env` / environment variables — never
hardcoded. Check `.gitignore` includes `.env` before committing.
