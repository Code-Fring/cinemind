# CineMind

A movie discovery engine that understands taste rather than relying on generic genres and ratings.

## Features

- **Natural Language Discovery** - Describe what you want to watch in your own words
- **Taste Memory** - Tracks watched movies, learns your preferences over time
- **Semantic Recommendations** - Uses embeddings for true similarity matching
- **Movie Intelligence** - Rich metadata from TMDB (cast, crew, ratings, content warnings)
- **Cinematic UI** - Dark, futuristic interface with smooth animations

## Tech Stack

### Backend
- FastAPI (Python 3.13+)
- Prisma ORM + PostgreSQL
- TMDB API for movie metadata
- Ollama for local embeddings & LLM
- JWT authentication

### Frontend
- Next.js 15 (App Router)
- React 19
- TanStack Query for server state
- Zustand for client state
- Framer Motion for animations
- Tailwind CSS for styling
- Sonner for toasts

## Prerequisites

- Docker & Docker Compose
- TMDB API key (free from [themoviedb.org](https://www.themoviedb.org/settings/api))
- Ollama (for local AI) - install from [ollama.ai](https://ollama.ai)

## Quick Start

### 1. Clone and configure

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your TMDB API key
# Get one at https://www.themoviedb.org/settings/api
```

### 2. Start with Docker Compose

```bash
# Start all services (PostgreSQL, Redis, Ollama, Backend, Frontend)
docker-compose up -d

# Pull required Ollama models (in another terminal)
docker exec -it cinemind-ollama ollama pull nomic-embed-text
docker exec -it cinemind-ollama ollama pull llama3.1:8b
```

### 3. Initialize database

```bash
# Run migrations
docker exec -it cinemind-backend prisma migrate deploy

# Generate Prisma client
docker exec -it cinemind-backend prisma generate
```

### 4. Sync movie data

```bash
# Sync popular movies (run inside backend container)
docker exec -it cinemind-backend python -c "
import asyncio
from app.services.sync import sync_service
asyncio.run(sync_service.sync_popular_movies(pages=10))
asyncio.run(sync_service.sync_top_rated_movies(pages=5))
"
```

### 5. Access the app

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Development

### Backend

```bash
cd backend

# Install dependencies
pip install -e ".[dev]"

# Generate Prisma client
prisma generate

# Run migrations
prisma migrate dev

# Start dev server
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend

# Install dependencies
pnpm install

# Start dev server
pnpm dev
```

### Ollama Models

```bash
# Embedding model (required)
ollama pull nomic-embed-text

# LLM for natural language understanding (required)
ollama pull llama3.1:8b

# Optional: smaller/faster models
ollama pull phi3:mini
ollama pull gemma2:2b
```

## Project Structure

```
cinemind/
├── backend/
│   ├── app/
│   │   ├── api/           # API routes (auth, movies, recommendations, taste)
│   │   ├── core/          # Config, database, security
│   │   ├── models/        # Pydantic schemas
│   │   ├── services/      # Business logic (TMDB, embeddings, recommender, taste, sync)
│   │   └── main.py        # FastAPI app
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── app/               # Next.js App Router pages
│   ├── components/        # React components
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utilities, API client, store
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login
- `GET /auth/me` - Get current user

### Movies
- `GET /movies/search?q={query}` - Search movies
- `GET /movies/{id}` - Get movie details
- `GET /movies/{id}/recommendations` - Get similar movies
- `POST /movies/sync` - Sync movies from TMDB

### Recommendations
- `POST /recommendations/natural` - Natural language recommendation
- `GET /recommendations/personalized` - Personalized recommendations

### Taste Memory
- `GET /taste/profile` - Get user taste profile
- `POST /taste/watch` - Mark movie as watched/liked/etc.
- `DELETE /taste/watch/{movieId}` - Remove from watched
- `GET /taste/watched` - Get watched movies
- `GET /taste/history` - Get search history

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `TMDB_API_KEY` | TMDB API key | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `OLLAMA_BASE_URL` | Ollama server URL | Yes |
| `OLLAMA_EMBEDDING_MODEL` | Embedding model name | Yes |
| `OLLAMA_LLM_MODEL` | LLM model name | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `NEXT_PUBLIC_API_URL` | Backend API URL for frontend | Yes |

## Testing

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
pnpm test
```

## License

MIT