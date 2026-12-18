export interface Genre {
  id: number;
  name: string;
}

export interface Cast {
  id: number;
  name: string;
  character?: string;
  profile_path?: string;
  order: number;
}

export interface Crew {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path?: string;
}

export interface Movie {
  id: string;
  tmdb_id: number;
  title: string;
  original_title?: string;
  overview?: string;
  poster_path?: string;
  backdrop_path?: string;
  release_date?: string;
  runtime?: number;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genres: Genre[];
  cast: Cast[];
  crew: Crew[];
  created_at: string;
  updated_at: string;
  match_reason?: string;
  similarity_score?: number;
}

export interface MovieListResponse {
  movies: Movie[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface RecommendationResponse {
  movie: Movie;
  reason: string;
  confidence: number;
}

export interface NaturalLanguageResponse {
  query: string;
  extracted_preferences: Record<string, unknown>;
  recommendations: RecommendationResponse[];
  alternatives: Movie[];
}

export interface WatchedMovie {
  id: string;
  movie: Movie;
  rating?: number;
  status: "WATCHED" | "LIKED" | "DISLIKED" | "SKIPPED" | "WATCHLIST";
  watched_at: string;
  notes?: string;
}

export interface Preference {
  key: string;
  value: { category: string; value: string };
  weight: number;
}

export interface TasteProfile {
  preferences: Preference[];
  watched_count: number;
  liked_genres: string[];
  favorite_directors: string[];
  favorite_actors: string[];
}

export interface SearchHistory {
  id: string;
  query: string;
  results: string[];
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  token_type: string;
  expires_in: number;
}