import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: { email: string; password: string; name?: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  me: () => api.get("/auth/me"),
};

export const moviesApi = {
  search: (query: string, page = 1, perPage = 20) =>
    api.get("/movies/search", { params: { q: query, page, per_page: perPage } }),
  get: (id: string) => api.get(`/movies/${id}`),
  recommendations: (id: string, limit = 10) =>
    api.get(`/movies/${id}/recommendations`, { params: { limit } }),
};

export const recommendationsApi = {
  natural: (query: string, limit = 10) =>
    api.post("/recommendations/natural", { query, limit }),
  personalized: (limit = 20) =>
    api.get("/recommendations/personalized", { params: { limit } }),
};

export const tasteApi = {
  profile: () => api.get("/taste/profile"),
  watch: (data: { movie_id: string; rating?: number; status?: string; notes?: string }) =>
    api.post("/taste/watch", data),
  unwatch: (movieId: string) => api.delete(`/taste/watch/${movieId}`),
  watched: (params?: { status?: string; limit?: number; offset?: number }) =>
    api.get("/taste/watched", { params }),
  history: (limit = 20) => api.get("/taste/history", { params: { limit } }),
};

export function getImageUrl(path: string | null | undefined, size: "w185" | "w342" | "w500" | "w780" | "original" = "w342"): string {
  if (!path) return "/placeholder-movie.png";
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function getBackdropUrl(path: string | null | undefined, size: "w300" | "w780" | "w1280" | "original" = "w780"): string {
  if (!path) return "/placeholder-backdrop.png";
  return `https://image.tmdb.org/t/p/${size}${path}`;
}