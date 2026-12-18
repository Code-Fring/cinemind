"use client";

import { motion } from "framer-motion";
import { Search, Clock, Loader2, X, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { useSearchHistory } from "@/hooks/useMovies";
import { useCurrentUser } from "@/hooks/useAuth";
import { useMovieStore } from "@/lib/store";
import { cn, truncate } from "@/lib/utils";
import { useRouter } from "next/navigation";

export default function HistoryPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useCurrentUser();
  const { data: history, isLoading } = useSearchHistory(50);
  const { recentSearches, addRecentSearch } = useMovieStore();

  const handleSearch = (query: string) => {
    addRecentSearch(query);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleClear = () => {
    if (confirm("Clear all search history?")) {
      useMovieStore.getState().clearRecentSearches();
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen pt-16">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-8">
          <HistorySkeleton />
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
            <h1 className="font-display font-bold text-3xl text-cinematic-50 mb-3">Sign in to view history</h1>
            <p className="text-cinematic-400 mb-6 max-w-md mx-auto">
              Your search history is saved to your account. Sign in to see what you've searched for.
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

      <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-3xl text-cinematic-50">Search History</h1>
              <p className="text-cinematic-400 mt-1">
                {history?.length || 0} recent searches
              </p>
            </div>
            {(history && history.length > 0) || recentSearches.length > 0 ? (
              <button onClick={handleClear} className="btn-secondary flex items-center gap-2">
                <X className="h-4 w-4" />
                Clear all
              </button>
            ) : null}
          </div>
        </motion.div>

        {(recentSearches.length > 0 || (history && history.length > 0)) ? (
          <>
            {recentSearches.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="mb-8"
              >
                <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-accent-400" />
                  Quick Access
                </h2>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.slice(0, 8).map((search) => (
                    <motion.button
                      key={search}
                      onClick={() => handleSearch(search)}
                      className="px-4 py-2 text-sm text-cinematic-300 hover:text-cinematic-100 bg-cinematic-800/50 border border-cinematic-700 rounded-full transition-all hover:border-accent-500/30"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      {search}
                    </motion.button>
                  ))}
                </div>
              </motion.section>
            )}

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4">Recent Searches</h2>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <HistoryItemSkeleton key={i} />
                  ))}
                </div>
              ) : history && history.length > 0 ? (
                <div className="space-y-3">
                  {history.map((item, i) => (
                    <motion.button
                      key={item.id}
                      onClick={() => handleSearch(item.query)}
                      className="w-full card-hover p-4 text-left group"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.05, 0.3), duration: 0.4 }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-accent-500/10 rounded-lg flex-shrink-0">
                          <Search className="h-5 w-5 text-accent-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-cinematic-100 group-hover:text-accent-400 transition-colors line-clamp-2">
                            {item.query}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-cinematic-500">
                            <span>{item.results.length} results</span>
                            <span>{new Date(item.created_at).toLocaleDateString()}</span>
                            <span>{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          </div>
                        </div>
                        <Clock className="h-5 w-5 text-cinematic-500 flex-shrink-0" />
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16"
                >
                  <Search className="h-12 w-12 text-cinematic-600 mx-auto mb-4" />
                  <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-2">
                    No search history yet
                  </h2>
                  <p className="text-cinematic-400 mb-6">
                    Your searches will appear here once you start discovering movies.
                  </p>
                  <button onClick={() => router.push("/")} className="btn-primary">
                    <Sparkles className="h-4 w-4 mr-2" />
                    Start Searching
                  </button>
                </motion.div>
              )}
            </motion.section>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <Search className="h-12 w-12 text-cinematic-600 mx-auto mb-4" />
            <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-2">
              No search history yet
            </h2>
            <p className="text-cinematic-400 mb-6">
              Your searches will appear here once you start discovering movies.
            </p>
            <button onClick={() => router.push("/")} className="btn-primary">
              <Sparkles className="h-4 w-4 mr-2" />
              Start Searching
            </button>
          </motion.div>
        )}
      </main>
    </div>
  );
}

function HistoryItemSkeleton() {
  return (
    <div className="card p-4 animate-pulse">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-cinematic-800 rounded-lg w-10 h-10 flex-shrink-0" />
        <div className="flex-1">
          <div className="h-5 w-3/4 bg-cinematic-800 rounded mb-2" />
          <div className="flex gap-3">
            <div className="h-4 w-20 bg-cinematic-800 rounded" />
            <div className="h-4 w-24 bg-cinematic-800 rounded" />
            <div className="h-4 w-28 bg-cinematic-800 rounded" />
          </div>
        </div>
        <div className="w-5 h-5 bg-cinematic-800 rounded flex-shrink-0" />
      </div>
    </div>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-8 w-48 bg-cinematic-800 rounded animate-pulse" />
          <div className="h-4 w-32 bg-cinematic-800 rounded animate-pulse mt-1" />
        </div>
        <div className="h-10 w-24 bg-cinematic-800 rounded animate-pulse" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <HistoryItemSkeleton key={i} />)}
      </div>
    </div>
  );
}