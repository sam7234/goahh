Voice-Enabled Multilingual RAG — HH Goa 2026, Task 2

A multilingual, voice-enabled Retrieval-Augmented Generation (RAG) system built for HH Goa 2026 — Task 2.

The system combines multilingual retrieval, reranking, speech-to-text, and grounded answer generation into a single pipeline:

Voice Input
    │
    ▼
Sarvam Saaras v3
    │
    ▼
Text Query
    │
    ▼
BGE-M3 Retrieval
    │
    ▼
Top 30 Candidates
    │
    ▼
BGE Reranker v2-M3
    │
    ▼
Top 5 Candidates
    │
    ▼
Context Construction
    │
    ▼
Sarvam 105B
    │
    ▼
Final Answer

Features

Multilingual retrieval across 13 Indian languages

Voice input through Sarvam Saaras v3

BGE-M3 multilingual embeddings

Persistent ChromaDB vector store

Two-stage retrieval:

BGE-M3 candidate retrieval

BGE multilingual reranking

Grounded answer generation using Sarvam 105B Conversations

Context-aware RAG prompting

Persistent vector-store sharing between systems

Latency benchmarking across the complete RAG pipeline

Architecture

End-to-End Pipeline

                    Voice Input
                        │
                        ▼
              ┌──────────────────┐
              │   Sarvam Saaras  │
              │       v3         │
              │   Speech → Text  │
              └────────┬─────────┘
                       │
                     Query
                       │
                       ▼
              ┌──────────────────┐
              │     BGE-M3      │
              │    Retrieval    │
              └────────┬─────────┘
                       │
                    Top 30
                       │
                       ▼
          ┌─────────────────────────┐
          │ BGE Reranker v2-M3      │
          │      Reranking          │
          └───────────┬─────────────┘
                      │
                    Top 5
                      │
                      ▼
             Context Construction
                      │
                      ▼
             ┌──────────────────┐
             │   Sarvam 105B   │
             │ Chat Completion │
             └────────┬─────────┘
                      │
                      ▼
                 Final Answer

The retrieval stage intentionally uses a larger candidate pool before reranking. BGE-M3 retrieves the top 30 candidates, after which the multilingual reranker selects the top 5 candidates used as context for answer generation.

Technology Stack

Component

Technology

Dataset

ai4bharat/IndicMSMARCO

Embedding Model

BAAI/bge-m3

Vector Database

ChromaDB

Reranker

BAAI/bge-reranker-v2-m3

Speech-to-Text

Sarvam Saaras v3

LLM

Sarvam 105B Conversations

Audio Conversion

FFmpeg

Data Processing

DuckDB / PyArrow

Language

Python

Dataset

Final Dataset

The final implementation uses:

ai4bharat/IndicMSMARCO

The dataset was validated across 13 Indian languages.

The languages used are:

Assamese
Bengali
Gujarati
Hindi
Kannada
Malayalam
Marathi
Nepali
Odia
Punjabi
Sanskrit
Tamil
Urdu

MSMARCO-XI Evaluation

The task-specified dataset was:

ai4bharat/MSMARCO-XI

It was evaluated during development but was not used for the final ingestion pipeline.

The per-language files in MSMARCO-XI were found to be single-row-group Parquet files. In the tested ingestion workflow, this forced full in-memory materialization during reads and repeatedly caused memory failures in free-tier Google Colab.

IndicMSMARCO provided clean per-language configurations and was therefore used for the rest of the project.

Retrieval

BGE-M3

The initial embedding model tested was:

sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2

It was rejected after retrieval-quality comparison.

The final embedding model is:

BAAI/bge-m3

BGE-M3 produces 1024-dimensional embeddings and provided better retrieval quality in the side-by-side comparison.

The retrieval implementation uses the query text to generate the searchable vector.

Retrieval flow

User Query
    │
    ▼
BGE-M3
    │
    ▼
1024-D Embedding
    │
    ▼
ChromaDB
    │
    ▼
Top 30 Candidates

ChromaDB is configured as a persistent local vector store using cosine similarity.

Reranking

Initial vector retrieval can return results that are semantically related to a query without actually answering the question.

For example, a query about the size of the Moon may retrieve information about the distance between the Moon and Earth, because the two questions share related concepts.

To reduce this problem, the system uses a two-stage retrieval architecture:

BGE-M3
   │
   ├── Top 30 candidates
   │
   ▼
BGE Reranker v2-M3
   │
   ├── Top 5 candidates
   │
   ▼
Context

The reranker used is:

BAAI/bge-reranker-v2-m3

Only the top 5 reranked results are passed to the generation stage.

Context Construction

The reranked results are converted into a context for the generation model.

Each context entry contains the retrieved question and its corresponding answer.

Conceptually:

Context 1:
Question: ...
Answer: ...

Context 2:
Question: ...
Answer: ...

...

Context 5:
Question: ...
Answer: ...

The resulting context is supplied to Sarvam 105B along with the original user query.

The generation prompt instructs the model to answer using only the supplied context and to return:

No relevant answer found.

when the supplied context does not contain enough information to answer the question.

Voice Pipeline

Voice input is handled using Sarvam Saaras v3.

The standalone speech-to-text prototype:

Accepts a local .mp4 voice recording.

Converts the audio to 16 kHz mono WAV using FFmpeg.

Sends the WAV file to Sarvam's speech-to-text endpoint.

Receives the transcription.

The resulting text is intended to become the input to the retrieval pipeline.

The intended flow is:

Voice
  │
  ▼
MP4
  │
  ▼
FFmpeg
  │
  ▼
16 kHz Mono WAV
  │
  ▼
Sarvam Saaras v3
  │
  ▼
Transcription
  │
  ▼
RAG Query

Answer Generation

The generation stage uses:

sarvam-105b-conversations

The retrieved and reranked context is supplied to Sarvam together with the original query.

The model is instructed to:

use only the provided context

avoid using outside knowledge

avoid inventing facts

return No relevant answer found. when the context does not sufficiently support an answer

This provides the grounding layer for the final RAG response.

Project Files

rag_chunking_strategy_documented.ipynb

Purpose: experimentation and strategy documentation.

This notebook documents the dataset, embedding, grouping, clustering, and chunking strategies evaluated during development.

Key decisions documented

Dataset

ai4bharat/IndicMSMARCO was selected for the final implementation instead of the task-specified ai4bharat/MSMARCO-XI because of the Parquet ingestion/memory issues described above.

Embedding Model

paraphrase-multilingual-MiniLM-L12-v2 was initially tested and rejected in favor of BGE-M3 based on retrieval quality.

Global K-Means

Global K-Means clustering was tested and rejected.

Unrelated topics such as:

geology

linguistics

marine biology

could end up in the same cluster without a guiding structure.

Metadata-Aware Grouping

The retained strategy was:

query_type
    ↓
grouping
    ↓
threshold-based clustering

A threshold of:

0.75

was selected after sweeping thresholds from:

0.60 → 0.85

and evaluating singleton rate and intra-cluster coherence.

The strategy was validated across the 13 Indian languages.

retrieval_documented.ipynb

Purpose: working retrieval implementation.

This notebook contains the actual ingestion and retrieval pipeline using:

BGE-M3

ChromaDB

persistent local storage

multilingual retrieval

It exposes a retrieval function supporting:

retrieve(
    query_text,
    lang_code=None,
    query_type=None,
    k=10
)

The vector store can be exported and shared between systems.

Note: the working ingestion implementation currently uses a simpler ingestion scheme than the grouping/clustering strategy documented in rag_chunking_strategy_documented.ipynb. The chunking notebook documents the validated strategy, while this notebook contains the working retrieval implementation.

try.py

Purpose: standalone speech-to-text prototype.

The script converts a local .mp4 file into a 16 kHz mono .wav file using FFmpeg and sends it to Sarvam Saaras v3 for transcription.

Performance

Latency Benchmark

Latency was measured across the RAG pipeline:

BGE-M3 Retrieval
        ↓
Reranker
        ↓
Context Building
        ↓
Sarvam Chat API

Component

P50

P70

P100

BGE-M3 Retrieval

0.107 s

0.119 s

0.288 s

Reranker

0.285 s

0.296 s

0.386 s

Context Building

0.000 s

0.000 s

0.000 s

Sarvam Chat API

0.550 s

0.565 s

2.524 s

Total RAG Pipeline

0.881 s

1.016 s

3.077 s

Measured Latency

P50: 0.881 seconds

P70: 1.016 seconds

P100: 3.077 seconds

P50 represents the median observed latency, P70 represents the 70th percentile, and P100 represents the maximum observed latency during the benchmark.

Latency Breakdown

User Query
    │
    ▼
BGE-M3 Retrieval
P50: 0.107s
    │
    ▼
Reranker
P50: 0.285s
    │
    ▼
Context Building
P50: ~0.000s
    │
    ▼
Sarvam Chat API
P50: 0.550s
    │
    ▼
Final Answer

Total P50: 0.881s
Total P70: 1.016s
Total P100: 3.077s

Sharing the Vector Store

The persisted Chroma vector store can be packaged for sharing:

zip -r indic_msmarco_bge_m3.zip ./chroma_store

To use a shared copy, extract the archive so that:

./chroma_store/

is available at the expected path.

Then load it using the same embedding model:

import chromadb
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("BAAI/bge-m3")

client = chromadb.PersistentClient(
    path="./chroma_store"
)

collection = client.get_collection(
    name="indic_msmarco_bge_m3"
)

print(collection.count())

The embedding model used for querying must match the model used to create the stored vectors.

The Chroma store does not store which embedding model produced the vectors, so using a mismatched embedding model can result in incorrect retrieval without necessarily producing an error.

Important Embedding Compatibility

The final vector store was created using:

BAAI/bge-m3

which produces:

1024-dimensional embeddings

Therefore, queries against this collection must also be embedded using BGE-M3.

Do not use a different embedding model such as:

sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2

for querying this collection.

The MiniLM model produces 384-dimensional embeddings and is incompatible with the BGE-M3 vector store.

Installation

Install the Python dependencies using:

pip install -r requirements.txt

The project also requires FFmpeg for the voice-to-WAV conversion step.

Verify FFmpeg with:

ffmpeg -version

Environment Variables

The Sarvam API key is loaded from an environment variable.

Create a .env file:

SARVAM_API_KEY=your_api_key_here

The API key should not be committed to the repository.

Project Structure

.
├── rag_chunking_strategy_documented.ipynb
├── retrieval_documented.ipynb
├── try.py
├── requirements.txt
├── .env
└── chroma_store/

The Chroma store may be distributed separately because of its size.

Development Decisions

The project went through several iterations before reaching the final architecture.

The major decisions were:

IndicMSMARCO
      │
      ▼
BGE-M3
      │
      ▼
ChromaDB
      │
      ▼
BGE Reranker
      │
      ▼
Sarvam 105B

The experimentation notebook documents the reasoning behind the dataset, embedding, clustering, and chunking decisions.

The retrieval notebook contains the working vector-store and retrieval implementation.

The speech-to-text prototype provides the voice input component.

Current System

The completed system combines:

multilingual dataset support across 13 Indian languages

BGE-M3 multilingual embeddings

persistent ChromaDB storage

BGE multilingual reranking

Sarvam Saaras v3 speech-to-text

Sarvam 105B answer generation

grounded context-based generation

latency benchmarking

shareable persistent vector storage

The resulting pipeline is:

                 ┌───────────────┐
                 │  Voice Input  │
                 └───────┬───────┘
                         │
                         ▼
                 ┌───────────────┐
                 │ Sarvam Saaras │
                 │      v3       │
                 └───────┬───────┘
                         │
                         ▼
                       Query
                         │
                         ▼
                 ┌───────────────┐
                 │    BGE-M3     │
                 │   Retrieval   │
                 └───────┬───────┘
                         │
                       Top 30
                         │
                         ▼
              ┌─────────────────────┐
              │ BGE Reranker v2-M3  │
              └──────────┬──────────┘
                         │
                        Top 5
                         │
                         ▼
                  RAG Context
                         │
                         ▼
              ┌─────────────────────┐
              │     Sarvam 105B     │
              │  Chat Completions   │
              └──────────┬──────────┘
                         │
                         ▼
                   Final Answer

Database Access

The persisted vector store is available separately from the source code.

For access to the database, please contact the project maintainer.
