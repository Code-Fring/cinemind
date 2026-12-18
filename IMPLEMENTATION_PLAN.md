# CineMind Implementation Plan

## Architecture Overview

```
cinemind/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── core/           # Config, security, database
│   │   ├── models/         # Pydantic models
│   │   ├── services/       # Business logic
│   │   │   ├── tmdb.py     # TMDB API integration
│   │   │   ├── embeddings.py  # Ollama embeddings
│   │   │   ├── recommender.py # Recommendation engine
│   │   │   └── taste.py    # Taste memory system
│   │   └── main.py         # FastAPI app
│   ├── tests/
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/               # Next.js 15 frontend
│   ├── app/                # App Router pages
│   ├── components/         # React components
│   ├── lib/                # Utilities, API client
│   ├── hooks/              # Custom hooks
│   ├── styles/             # Global styles
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml      # Local development
└── README.md
```

## Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **Prisma ORM** - Type-safe database access
- **PostgreSQL** - Primary database
- **TMDB API** - Movie metadata (free tier)
- **Ollama** - Local embeddings (nomic-embed-text, mxbai-embed-large)
- **Pydantic v2** - Data validation
- **pytest** - Testing

### Frontend
- **Next.js 15** - React framework with App Router
- **Nuxt UI / shadcn/ui** - Component library
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **TanStack Query** - Server state
- **Zustand** - Client state
- **React Hook Form + Zod** - Forms
- **TypeScript** - Type safety

## Database Schema (Prisma)

```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  watchedMovies WatchedMovie[]
  preferences   Preference[]
  searches      Search[]
}

model Movie {
  id              String    @id @default(cuid())
  tmdbId          Int       @unique
  title           String
  originalTitle   String?
  overview        String?
  posterPath      String?
  backdropPath    String?
  releaseDate     DateTime?
  runtime         Int?
  voteAverage     Float?
  voteCount       Int?
  popularity      Float?
  genres          Genre[]
  cast            Cast[]
  crew            Crew[]
  embeddings      Embedding[]
  watchedBy       WatchedMovie[]
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model Genre {
  id    String @id @default(cuid())
  tmdbId Int   @unique
  name  String
  movies Movie[]
}

model Cast {
  id        String @id @default(cuid())
  tmdbId    Int
  name      String
  character String?
  profilePath String?
  order     Int
  movieId   String
  movie     Movie  @relation(fields: [movieId], references: [id])
}

model Crew {
  id       String @id @default(cuid())
  tmdbId   Int
  name     String
  job      String
  department String
  profilePath String?
  movieId  String
  movie    Movie  @relation(fields: [movieId], references: [id])
}

model Embedding {
  id        String @id @default(cuid())
  movieId   String @unique
  movie     Movie  @relation(fields: [movieId], references: [id])
  vector    Float[] // Stored as JSON/array
  model     String // e.g., "nomic-embed-text"
  createdAt DateTime @default(now())
}

model WatchedMovie {
  id        String @id @default(cuid())
  userId    String
  user      User   @relation(fields: [userId], references: [id])
  movieId   String
  movie     Movie  @relation(fields: [movieId], references: [id])
  rating    Int?   // 1-10
  status    WatchStatus @default(WATCHED)
  watchedAt DateTime @default(now())
  notes     String?
  @@unique([userId, movieId])
}

model Preference {
  id          String @id @default(cuid())
  userId      String
  user        User   @relation(fields: [userId], references: [id])
  key         String // e.g., "humour_style", "pacing", "themes"
  value       String // JSON string
  weight      Float  @default(1.0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Search {
  id        String @id @default(cuid())
  userId    String
  user      User   @relation(fields: [userId], references: [id])
  query     String
  results   String // JSON array of movie IDs
  createdAt DateTime @default(now())
}

enum WatchStatus {
  WATCHED
  LIKED
  DISLIKED
  SKIPPED
  WATCHLIST
}
```

## API Endpoints

### Movies
- `GET /api/movies/search` - Search movies by query
- `GET /api/movies/{id}` - Get movie details
- `GET /api/movies/{id}/recommendations` - Get similar movies
- `POST /api/movies/sync` - Sync popular movies from TMDB

### Recommendations
- `POST /api/recommendations/natural` - Natural language recommendation
- `GET /api/recommendations/personalized` - Personalized recommendations
- `POST /api/recommendations/feedback` - Submit feedback (like/dislike/skip)

### Taste Memory
- `GET /api/taste/profile` - Get user taste profile
- `POST /api/taste/watch` - Mark movie as watched
- `POST /api/taste/rate` - Rate a movie
- `DELETE /api/taste/watch/{movieId}` - Remove from watched

### User
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/user/me` - Get current user

## Recommendation Engine Design

### Embedding Generation
1. Combine movie metadata: title + overview + genres + top cast + director
2. Generate embeddings using Ollama (nomic-embed-text or mxbai-embed-large)
3. Store in database with model version

### Natural Language Processing
1. User query → Extract semantic intent using LLM (Ollama: llama3.1, phi3, etc.)
2. Generate embedding for the query
3. Find nearest neighbors in embedding space
4. Filter out watched movies
5. Rank by similarity + personalization signals

### Personalization Signals
- Liked movies: +weight
- Disliked movies: -weight
- Preferred genres/directors/actors: boost
- Watched movies: exclude
- Diversity: penalize too-similar recommendations

## Frontend Pages

1. **Home** - Hero search, recent searches, personalized picks
2. **Search Results** - Grid of movie cards with filters
3. **Movie Detail** - Full info, cast, recommendations, actions
4. **Profile** - Watched movies, taste profile, preferences
5. **Collections** - User-created movie lists

## UI Components

- `MovieCard` - Poster, title, year, rating, match reason
- `MovieDetail` - Backdrop, info, cast, crew, similar movies
- `SearchInput` - Natural language input with suggestions
- `TasteChip` - Display preference tags
- `RecommendationCard` - Movie + explanation
- `LoadingSkeleton` - For async states

## Animation Strategy (Framer Motion)
- Page transitions: fade + slide
- Movie cards: stagger entrance, hover lift
- Search results: animate in/out
- Modal/Detail: spring entrance

## Error Handling
- TMDB API: Retry with exponential backoff, cache responses
- Ollama: Fallback to keyword-based search if unavailable
- Database: Connection pooling, graceful degradation
- Frontend: Error boundaries, toast notifications

## Testing Strategy
- Unit: Services, utilities, embedding logic
- Integration: API endpoints, database operations
- E2E: Critical user flows (search → recommend → watch)

## Configuration

### Environment Variables
```env
# Backend
DATABASE_URL=postgresql://user:pass@localhost:5432/cinemind
TMDB_API_KEY=your_tmdb_key
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
OLLAMA_LLM_MODEL=llama3.1:8b
JWT_SECRET=your_secret
JWT_ALGORITHM=HS256

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Development Workflow
1. `docker-compose up -d` - Start PostgreSQL
2. `cd backend && pip install -e . && prisma migrate dev`
3. `cd backend && uvicorn app.main:app --reload`
4. `cd frontend && npm install && npm run dev`
5. `ollama pull nomic-embed-text && ollama pull llama3.1:8b`

## Phase 1: Foundation (Week 1)
- [ ] Project setup, Docker, database
- [ ] TMDB integration, movie sync
- [ ] Basic API structure
- [ ] Embedding generation pipeline

## Phase 2: Recommendation Engine (Week 2)
- [ ] Natural language query parsing
- [ ] Semantic search implementation
- [ ] Personalization logic
- [ ] Taste memory system

## Phase 3: Frontend (Week 3)
- [ ] Next.js setup with components
- [ ] Movie search & results UI
- [ ] Movie detail page
- [ ] Profile & taste visualization

## Phase 4: Polish (Week 4)
- [ ] Animations, accessibility
- [ ] Error handling, loading states
- [ ] Tests (unit, integration, E2E)
- [ ] Documentation