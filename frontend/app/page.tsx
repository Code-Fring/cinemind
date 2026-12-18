"use client";

import { motion } from "framer-motion";
import { Search, Film, Heart, Sparkles, Clock, Users, Trophy } from "lucide-react";
import { Header } from "@/components/Header";
import { SearchInput } from "@/components/SearchInput";
import { MovieCard, MovieCardSkeleton } from "@/components/MovieCard";
import { useNaturalLanguageSearch, usePersonalizedRecommendations, useSearchHistory } from "@/hooks/useMovies";
import { useMovieStore } from "@/lib/store";
import { cn, truncate } from "@/lib/utils";
import { useState, useEffect } from "react";
import Link from "next/link";

const exampleQueries = [
  "Something as absurdly funny as the Infinity War banter between Star-Lord and Tony Stark",
  "A slow-burn mystery with an unreliable narrator like Gone Girl",
  "Visually stunning sci-fi with philosophical themes like Blade Runner 2049",
  "Heartwarming found-family story with great character chemistry",
  "Atmospheric horror that relies on dread rather than jump scares",
  "A clever heist movie with satisfying twists and turns",
];

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showExamples, setShowExamples] = useState(true);
  const { personalizedRecs, isLoading: personalizedLoading } = usePersonalizedRecommendations(8);
  const { history } = useSearchHistory(5);
  const { addRecentSearch } = useMovieStore();

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    addRecentSearch(query);
    setShowExamples(false);
    window.location.href = `/search?q=${encodeURIComponent(query)}`;
  };

  return (
    <div className="min-h-screen pt-16">
      <Header />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-16"
        >
          <div className="text-center max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-500/10 border border-accent-500/20 text-accent-400 text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              Discover movies by taste, not genre
            </motion.div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-cinematic-50 mb-6 text-balance">
              What do you feel like watching?
            </h1>

            <p className="text-lg text-cinematic-400 mb-8 max-w-2xl mx-auto text-balance">
              Describe it in your own words. No genres, no ratings — just the vibe you're looking for.
            </p>

            <SearchInput
              onSearch={handleSearch}
              placeholder="e.g., \"A slow-burn mystery with an unreliable narrator like Gone Girl\""
              autoFocus
              className="w-full max-w-2xl mx-auto"
            />

            {showExamples && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="mt-8"
              >
                <p className="text-sm text-cinematic-500 mb-4">Try asking for:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {exampleQueries.map((example, i) => (
                    <motion.button
                      key={example}
                      onClick={() => handleSearch(example)}
                      className="px-4 py-2 text-sm text-cinematic-300 hover:text-cinematic-100 bg-cinematic-800/50 border border-cinematic-700 rounded-full transition-all hover:border-accent-500/30"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                    >
                      {truncate(example, 50)}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </motion.section>

        {personalizedRecs.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
            className="mb-16"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent-500/10 rounded-lg">
                  <Sparkles className="h-5 w-5 text-accent-400" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-2xl text-cinematic-50">Picked for you</h2>
                  <p className="text-sm text-cinematic-400">Based on your watch history</p>
                </div>
              </div>
              <Link
                href="/profile"
                className="text-sm text-accent-400 hover:text-accent-300 font-medium flex items-center gap-1"
              >
                View all →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
              {personalizedLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <MovieCardSkeleton key={i} variant="default" />
                ))
              ) : (
                personalizedRecs.map((rec, i) => (
                  <motion.div
                    key={rec.movie.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.05, duration: 0.4 }}
                  >
                    <MovieCard
                      movie={rec.movie}
                      showReason
                      onClick={() => window.location.href = `/movie/${rec.movie.id}`}
                    />
                  </motion.div>
                ))
              )}
            </div>
          </motion.section>
        )}

        {history.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.4 }}
            className="mb-16"
          >
            <h2 className="font-display font-bold text-2xl text-cinematic-50 mb-6">Recent searches</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.slice(0, 6).map((item, i) => (
                <motion.button
                  key={item.id}
                  onClick={() => window.location.href = `/search?q=${encodeURIComponent(item.query)}`}
                  className="card-hover p-5 text-left group"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.4 }}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-accent-500/10 rounded-lg flex-shrink-0">
                      <Search className="h-5 w-5 text-accent-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-cinematic-100 group-hover:text-accent-400 transition-colors line-clamp-2">
                        {item.query}
                      </p>
                      <p className="text-sm text-cinematic-500 mt-1">
                        {item.results.length} results • {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.6 }}
          className="border-t border-cinematic-800/50 pt-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            {[
              { icon: Film, title: "Real Movie Data", desc: "Powered by TMDB with 500k+ movies" },
              { icon: Heart, title: "Learns Your Taste", desc: "Remembers what you love and hate" },
              { icon: Users, title: "No Algorithms", desc: "Semantic understanding, not generic filters" },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + i * 0.1, duration: 0.4 }}
                className="p-6"
              >
                <div className="mx-auto mb-4 p-3 bg-cinematic-900/50 rounded-xl w-fit">
                  <item.icon className="h-8 w-8 text-accent-400" />
                </div>
                <h3 className="font-display font-semibold text-lg text-cinematic-50 mb-2">{item.title}</h3>
                <p className="text-cinematic-400 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>
      </main>

      <footer className="border-t border-cinematic-800/50 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-cinematic-500">
          <p>Movie data from <a href="https://www.themoviedb.org/" target="_blank" rel="noopener" className="text-accent-400 hover:underline">TMDB</a>. Built with care.</p>
        </div>
      </footer>
    </div>
  );
}