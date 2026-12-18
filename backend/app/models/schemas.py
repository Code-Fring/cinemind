from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, HttpUrl
from enum import Enum


class WatchStatus(str, Enum):
    WATCHED = "WATCHED"
    LIKED = "LIKED"
    DISLIKED = "DISLIKED"
    SKIPPED = "SKIPPED"
    WATCHLIST = "WATCHLIST"


class GenreResponse(BaseModel):
    id: int
    name: str


class CastResponse(BaseModel):
    id: int
    name: str
    character: Optional[str] = None
    profile_path: Optional[str] = None
    order: int


class CrewResponse(BaseModel):
    id: int
    name: str
    job: str
    department: str
    profile_path: Optional[str] = None


class MovieBase(BaseModel):
    tmdb_id: int
    title: str
    original_title: Optional[str] = None
    overview: Optional[str] = None
    poster_path: Optional[str] = None
    backdrop_path: Optional[str] = None
    release_date: Optional[datetime] = None
    runtime: Optional[int] = None
    vote_average: Optional[float] = None
    vote_count: Optional[int] = None
    popularity: Optional[float] = None


class MovieResponse(MovieBase):
    id: str
    genres: list[GenreResponse] = []
    cast: list[CastResponse] = []
    crew: list[CrewResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MovieDetailResponse(MovieResponse):
    match_reason: Optional[str] = None
    similarity_score: Optional[float] = None


class MovieListResponse(BaseModel):
    movies: list[MovieResponse]
    total: int
    page: int
    per_page: int
    total_pages: int


class SearchQuery(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    limit: int = Field(default=10, ge=1, le=50)
    exclude_watched: bool = True


class NaturalLanguageRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    limit: int = Field(default=10, ge=1, le=20)


class RecommendationResponse(BaseModel):
    movie: MovieDetailResponse
    reason: str
    confidence: float


class NaturalLanguageResponse(BaseModel):
    query: str
    extracted_preferences: dict
    recommendations: list[RecommendationResponse]
    alternatives: list[MovieResponse] = []


class WatchedMovieCreate(BaseModel):
    movie_id: str
    rating: Optional[int] = Field(default=None, ge=1, le=10)
    status: WatchStatus = WatchStatus.WATCHED
    notes: Optional[str] = None


class WatchedMovieResponse(BaseModel):
    id: str
    movie: MovieResponse
    rating: Optional[int] = None
    status: WatchStatus
    watched_at: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class PreferenceResponse(BaseModel):
    key: str
    value: dict
    weight: float


class TasteProfileResponse(BaseModel):
    preferences: list[PreferenceResponse]
    watched_count: int
    liked_genres: list[str]
    favorite_directors: list[str]
    favorite_actors: list[str]


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class UserResponse(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SearchHistoryResponse(BaseModel):
    id: str
    query: str
    results: list[str]
    created_at: datetime

    class Config:
        from_attributes = True


class ErrorResponse(BaseModel):
    detail: str


class SyncMoviesRequest(BaseModel):
    pages: int = Field(default=5, ge=1, le=50)