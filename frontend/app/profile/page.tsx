"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Image } from "next/image";
import { Heart, Check, X, Eye, Loader2, Film, Trash2, Sparkles, User, Settings } from "lucide-react";
import { Header } from "@/components/Header";
import { MovieCard, MovieCardSkeleton } from "@/components/MovieCard";
import { useWatchedMovies, useTasteProfile, useRemoveWatched, useCurrentUser } from "@/hooks/useMovies";
import { useAuthStore } from "@/lib/store";
import { formatYear, formatRating, formatRuntime, getImageUrl, getStatusColor, getStatusLabel, cn, truncate } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const STATUS_FILTERS = [
  { value: "all", label: "All", icon: Film },
  { value: "LIKED", label: "Loved", icon: Heart },
  { value: "WATCHED", label: "Watched", icon: Check },
  { value: "WATCHLIST", label: "Watchlist", icon: Eye },
  { value: "DISLIKED", label: "Disliked", icon: X },
] as const;

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useCurrentUser();
  const { token, clearAuth } = useAuthStore();
  const [activeFilter, setActiveFilter] = useState<STATUS_FILTERS[0]["value"]>("all");
  const [activeTab, setActiveTab] = useState<"movies" | "taste">("movies");

  const { data: watchedMovies, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } = useWatchedMovies({
    status: activeFilter === "all" ? undefined : activeFilter,
    limit: 20,
  });

  const { data: tasteProfile, isLoading: tasteLoading } = useTasteProfile();
  const removeWatched = useRemoveWatched();

  const handleRemove = async (movieId: string) => {
    try {
      await removeWatched.mutateAsync(movieId);
      toast.success("Removed from your list");
    } catch {
      toast.error("Failed to remove");
    }
  };

  const handleSignOut = () => {
    clearAuth();
    router.push("/");
  };

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen pt-16">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-8">
          <ProfileSkeleton />
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-16">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-16 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mx-auto mb-6 p-3 bg-cinematic-900/50 rounded-xl w-fit border border-cinematic-700">
              <Sparkles className="h-12 w-12 text-accent-400" />
            </div>
            <h1 className="font-display font-bold text-3xl text-cinematic-50 mb-3">Sign in to view your profile</h1>
            <p className="text-cinematic-400 mb-6 max-w-md mx-auto">
              Track movies you've watched, get personalized recommendations, and build your taste profile.
            </p>
            <button onClick={() => router.push("/login")} className="btn-primary">
              Sign In
            </button>
          </motion.div>
        </main>
      </div>
    );
  }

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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-3xl text-cinematic-50">
                {user?.name || "Your Profile"}
              </h1>
              <p className="text-cinematic-400 mt-1">{watchedMovies?.length || 0} movies tracked</p>
            </div>
            <button onClick={handleSignOut} className="btn-secondary flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </motion.div>

        <div className="border-b border-cinematic-800/50 mb-8">
          <nav className="flex gap-1" aria-label="Profile tabs">
            {[
              { id: "movies", label: "Movies", count: watchedMovies?.length || 0 },
              { id: "taste", label: "Taste Profile", count: tasteProfile?.preferences.length || 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "px-4 py-3 text-sm font-medium rounded-t-lg transition-all flex items-center gap-2",
                  activeTab === tab.id
                    ? "bg-cinematic-900 text-accent-400 border-b-2 border-accent-500"
                    : "text-cinematic-400 hover:text-cinematic-100 hover:bg-cinematic-800/50"
                )}
              >
                {tab.id === "movies" ? <Film className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {tab.label}
                <span className="px-2 py-0.5 text-xs bg-cinematic-800 text-cinematic-400 rounded-full">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "movies" && (
            <motion.div
              key="movies"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Filter by status">
                {STATUS_FILTERS.map((filter) => {
                  const Icon = filter.icon;
                  const isActive = activeFilter === filter.value;
                  return (
                    <button
                      key={filter.value}
                      onClick={() => setActiveFilter(filter.value)}
                      role="tab"
                      aria-selected={isActive}
                      className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                        isActive
                          ? "bg-accent-500/10 text-accent-400 border border-accent-500/20"
                          : "text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50 border border-cinematic-700"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              {watchedMovies && watchedMovies.length === 0 && !isLoading ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16"
                >
                  <Film className="h-12 w-12 text-cinematic-600 mx-auto mb-4" />
                  <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-2">
                    No movies yet
                  </h2>
                  <p className="text-cinematic-400 mb-6">
                    Start tracking movies you've watched to build your taste profile.
                  </p>
                  <button onClick={() => router.push("/")} className="btn-primary">
                    <Sparkles className="h-4 w-4 mr-2" />
                    Discover Movies
                  </button>
                </motion.div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 mb-8">
                    {isLoading ? (
                      Array.from({ length: 20 }).map((_, i) => (
                        <MovieCardSkeleton key={i} variant="default" />
                      ))
                    ) : (
                      watchedMovies?.map((item, i) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.4 }}
                        >
                          <MovieCard
                            movie={item.movie}
                            variant="default"
                            showReason={false}
                            onClick={() => router.push(`/movie/${item.movie.id}`)}
                          />
                        </motion.div>
                      ))
                    )}
                  </div>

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
            </motion.div>
          )}

          {activeTab === "taste" && (
            <motion.div
              key="taste"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-8"
            >
              {tasteLoading ? (
                <TasteProfileSkeleton />
              ) : tasteProfile ? (
                <>
                  {tasteProfile.liked_genres.length > 0 && (
                    <section>
                      <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4 flex items-center gap-2">
                        <Film className="h-5 w-5 text-accent-400" />
                        Favorite Genres
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {tasteProfile.liked_genres.map((genre) => (
                          <span key={genre} className="px-4 py-2 bg-cinematic-800/50 border border-cinematic-700 rounded-lg text-cinematic-300 hover:text-cinematic-100 hover:border-accent-500/30 transition-colors">
                            {genre}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {tasteProfile.favorite_directors.length > 0 && (
                    <section>
                      <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4 flex items-center gap-2">
                        <User className="h-5 w-5 text-accent-400" />
                        Favorite Directors
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {tasteProfile.favorite_directors.map((director) => (
                          <span key={director} className="px-4 py-2 bg-cinematic-800/50 border border-cinematic-700 rounded-lg text-cinematic-300 hover:text-cinematic-100 hover:border-accent-500/30 transition-colors">
                            {director}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {tasteProfile.favorite_actors.length > 0 && (
                    <section>
                      <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4 flex items-center gap-2">
                        <User className="h-5 w-5 text-accent-400" />
                        Favorite Actors
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {tasteProfile.favorite_actors.map((actor) => (
                          <span key={actor} className="px-4 py-2 bg-cinematic-800/50 border border-cinematic-700 rounded-lg text-cinematic-300 hover:text-cinematic-100 hover:border-accent-500/30 transition-colors">
                            {actor}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {tasteProfile.preferences.length > 0 && (
                    <section>
                      <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-accent-400" />
                        Taste Preferences
                      </h2>
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {tasteProfile.preferences.slice(0, 12).map((pref) => {
                          const parsed = pref.value;
                          return (
                            <div key={pref.key} className="card p-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-cinematic-500 uppercase tracking-wider">{parsed.category}</span>
                                <span className="px-2 py-0.5 text-xs bg-accent-500/20 text-accent-400 rounded-full">
                                  {pref.weight.toFixed(1)}x
                                </span>
                              </div>
                              <p className="font-medium text-cinematic-100">{parsed.value}</p>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {(tasteProfile.liked_genres.length === 0 &&
                    tasteProfile.favorite_directors.length === 0 &&
                    tasteProfile.favorite_actors.length === 0 &&
                    tasteProfile.preferences.length === 0) && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-16"
                    >
                      <Sparkles className="h-12 w-12 text-cinematic-600 mx-auto mb-4" />
                      <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-2">
                        Your taste profile is empty
                      </h2>
                      <p className="text-cinematic-400 mb-6">
                        Start rating and watching movies to build your unique taste profile.
                      </p>
                      <button onClick={() => router.push("/")} className="btn-primary">
                        <Film className="h-4 w-4 mr-2" />
                        Discover Movies
                      </button>
                    </motion.div>
                  )}
                </>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-cinematic-800 rounded animate-pulse" />
          <div className="h-4 w-32 bg-cinematic-800 rounded animate-pulse" />
        </div>
        <div className="h-10 w-24 bg-cinematic-800 rounded animate-pulse" />
      </div>
      <div className="h-10 bg-cinematic-800 rounded animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
        {Array.from({ length: 20 }).map((_, i) => <MovieCardSkeleton key={i} variant="default" />)}
      </div>
    </div>
  );
}

function TasteProfileSkeleton() {
  return (
    <div className="space-y-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card p-6 animate-pulse space-y-4">
          <div className="h-6 w-48 bg-cinematic-800 rounded" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, j) => (
              <div key={j} className="h-8 w-24 bg-cinematic-800 rounded" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}