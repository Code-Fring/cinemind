"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Loader2, Filter, X } from "lucide-react";
import { Header } from "@/components/Header";
import { SearchInput } from "@/components/SearchInput";
import { MovieCard, MovieCardSkeleton } from "@/components/MovieCard";
import { useMovieSearch, useNaturalLanguageSearch } from "@/hooks/useMovies";
import { useMovieStore } from "@/lib/store";
import { cn, truncate, debounce } from "@/lib/utils";
import { useSearchParams, useRouter } from "next/navigation";

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary",
  "Drama", "Family", "Fantasy", "History", "Horror", "Music",
  "Mystery", "Romance", "Science Fiction", "TV Movie", "Thriller", "War", "Western",
];

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const { addRecentSearch } = useMovieStore();

  const { data: searchResults, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } = useMovieSearch(query, page, 20);
  const { data: nlResults } = useNaturalLanguageSearch(query, 10);

  useEffect(() => {
    if (initialQuery && !query) {
      setQuery(initialQuery);
    }
  }, [initialQuery, query]);

  const handleSearch = (q: string) => {
    setQuery(q);
    setPage(1);
    addRecentSearch(q);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (selectedGenres.length) params.set("genres", selectedGenres.join(","));
    router.push(`/search?${params.toString()}`, { scroll: false });
  };

  const handleGenreToggle = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleClearFilters = () => {
    setSelectedGenres([]);
    setPage(1);
  };

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const displayResults = nlResults?.recommendations?.map((r) => r.movie) || searchResults?.movies || [];

  return (
    <div className="min-h-screen pt-16">
      <Header />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display font-bold text-3xl text-cinematic-50">
                Search Results
              </h1>
              {query && (
                <p className="text-cinematic-400 mt-1">
                  Showing results for <span className="text-cinematic-100 font-medium">"{truncate(query, 60)}"</span>
                  {selectedGenres.length > 0 && (
                    <> filtered by {selectedGenres.join(", ")}</>
                  )}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
                {selectedGenres.length > 0 && (
                  <span className="px-2 py-0.5 text-xs bg-accent-500/20 text-accent-400 rounded-full">
                    {selectedGenres.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <SearchInput
            onSearch={handleSearch}
            placeholder="Refine your search..."
            className="w-full max-w-2xl"
          />
        </motion.div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8 glass rounded-xl p-4 border-cinematic-700"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-cinematic-100">Genres</h3>
                {selectedGenres.length > 0 && (
                  <button
                    onClick={handleClearFilters}
                    className="text-sm text-accent-400 hover:text-accent-300 flex items-center gap-1"
                  >
                    <X className="h-3 w-3" />
                    Clear all
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => handleGenreToggle(genre)}
                    className={cn(
                      "px-3 py-1.5 text-sm rounded-full transition-all",
                      selectedGenres.includes(genre)
                        ? "bg-accent-500/20 text-accent-400 border border-accent-500/30"
                        : "bg-cinematic-800/50 text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800 border border-cinematic-700"
                    )}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {displayResults.length === 0 && !isLoading && query ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Search className="h-12 w-12 text-cinematic-600 mx-auto mb-4" />
            <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-2">
              No movies found
            </h2>
            <p className="text-cinematic-400">
              Try a different description or broaden your search.
            </p>
          </motion.div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 mb-8"
              role="list"
              aria-label="Movie results"
            >
              {isLoading ? (
                Array.from({ length: 20 }).map((_, i) => (
                  <MovieCardSkeleton key={i} variant="default" />
                ))
              ) : (
                displayResults.map((movie, i) => (
                  <motion.div
                    key={movie.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }}
                  >
                    <MovieCard
                      movie={movie}
                      showReason={!!nlResults?.recommendations}
                      onClick={() => router.push(`/movie/${movie.id}`)}
                    />
                  </motion.div>
                ))
              )}
            </motion.div>

            {hasNextPage && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center"
              >
                <button
                  onClick={loadMore}
                  disabled={isFetchingNextPage}
                  className="btn-secondary"
                >
                  {isFetchingNextPage ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Loading...
                    </>
                  ) : (
                    "Load more"
                  )}
                </button>
              </motion.div>
            )}
          </>
        )}
      </main>
    </div>
  );
}