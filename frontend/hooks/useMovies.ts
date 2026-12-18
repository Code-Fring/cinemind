import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { moviesApi, recommendationsApi, tasteApi } from "@/lib/api";
import type { Movie, MovieListResponse, NaturalLanguageResponse, WatchedMovie, TasteProfile, SearchHistory } from "@/lib/types";

export function useMovieSearch(query: string, page = 1, perPage = 20) {
  return useQuery<MovieListResponse>({
    queryKey: ["movies", "search", query, page, perPage],
    queryFn: () => moviesApi.search(query, page, perPage).then((res) => res.data),
    enabled: query.length > 0,
    staleTime: 30_000,
  });
}

export function useMovie(id: string) {
  return useQuery<Movie>({
    queryKey: ["movies", "detail", id],
    queryFn: () => moviesApi.get(id).then((res) => res.data),
    enabled: !!id,
  });
}

export function useMovieRecommendations(id: string, limit = 10) {
  return useQuery<Movie[]>({
    queryKey: ["movies", "recommendations", id, limit],
    queryFn: () => moviesApi.recommendations(id, limit).then((res) => res.data),
    enabled: !!id,
  });
}

export function useNaturalLanguageSearch(query: string, limit = 10) {
  return useQuery<NaturalLanguageResponse>({
    queryKey: ["recommendations", "natural", query, limit],
    queryFn: () => recommendationsApi.natural(query, limit).then((res) => res.data),
    enabled: query.length > 0,
    staleTime: 60_000,
  });
}

export function usePersonalizedRecommendations(limit = 20) {
  return useQuery<{ movie: Movie; reason: string; confidence: number }[]>({
    queryKey: ["recommendations", "personalized", limit],
    queryFn: () => recommendationsApi.personalized(limit).then((res) => res.data),
  });
}

export function useTasteProfile() {
  return useQuery<TasteProfile>({
    queryKey: ["taste", "profile"],
    queryFn: () => tasteApi.profile().then((res) => res.data),
  });
}

export function useWatchedMovies(params?: { status?: string; limit?: number; offset?: number }) {
  return useQuery<WatchedMovie[]>({
    queryKey: ["taste", "watched", params],
    queryFn: () => tasteApi.watched(params).then((res) => res.data),
  });
}

export function useSearchHistory(limit = 20) {
  return useQuery<SearchHistory[]>({
    queryKey: ["taste", "history", limit],
    queryFn: () => tasteApi.history(limit).then((res) => res.data),
  });
}

export function useMarkWatched() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { movie_id: string; rating?: number; status?: string; notes?: string }) =>
      tasteApi.watch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taste", "watched"] });
      queryClient.invalidateQueries({ queryKey: ["taste", "profile"] });
      queryClient.invalidateQueries({ queryKey: ["recommendations", "personalized"] });
    },
  });
}

export function useRemoveWatched() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (movieId: string) => tasteApi.unwatch(movieId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taste", "watched"] });
      queryClient.invalidateQueries({ queryKey: ["taste", "profile"] });
      queryClient.invalidateQueries({ queryKey: ["recommendations", "personalized"] });
    },
  });
}