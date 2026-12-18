"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Image } from "next/image";
import { ChevronLeft, ChevronRight, Star, Clock, Ticket, Heart, Eye, Share2, Check, X, Loader2 } from "lucide-react";
import { Header } from "@/components/Header";
import { MovieCard, MovieCardSkeleton } from "@/components/MovieCard";
import { useMovie, useMovieRecommendations, useMarkWatched, useRemoveWatched, useCurrentUser } from "@/hooks/useMovies";
import { useAuthStore } from "@/lib/store";
import { getBackdropUrl, getImageUrl, formatRuntime, formatYear, formatRating, getStatusColor, getStatusLabel, cn, truncate } from "@/lib/utils";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "LIKED", label: "Loved it", icon: Heart },
  { value: "WATCHED", label: "Watched", icon: Check },
  { value: "WATCHLIST", label: "Watchlist", icon: Eye },
  { value: "DISLIKED", label: "Disliked", icon: X },
  { value: "SKIPPED", label: "Skipped", icon: X },
] as const;

export default function MovieDetailPage() {
  const params = useParams();
  const router = useRouter();
  const movieId = params.id as string;
  const { user, isAuthenticated } = useCurrentUser();
  const { token } = useAuthStore();

  const { data: movie, isLoading, error } = useMovie(movieId);
  const { data: recommendations, isLoading: recsLoading } = useMovieRecommendations(movieId, 10);
  const markWatched = useMarkWatched();
  const removeWatched = useRemoveWatched();

  const [activeTab, setActiveTab] = useState<"details" | "cast" | "similar">("details");
  const [backdropIndex, setBackdropIndex] = useState(0);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<STATUS_OPTIONS[0]["value"]>("WATCHED");
  const [rating, setRating] = useState(5);
  const [notes, setNotes] = useState("");

  const handleStatusSubmit = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in to track movies");
      router.push("/login");
      return;
    }

    try {
      if (movie) {
        await markWatched.mutateAsync({
          movie_id: movie.id,
          status: selectedStatus as any,
          rating: selectedStatus === "LIKED" || selectedStatus === "WATCHED" ? rating : undefined,
          notes: notes || undefined,
        });
        toast.success(`Marked as ${getStatusLabel(selectedStatus)}`);
      }
    } catch {
      toast.error("Failed to update status");
    }
    setShowStatusModal(false);
  };

  const handleRemove = async () => {
    if (!movie) return;
    try {
      await removeWatched.mutateAsync(movie.id);
      toast.success("Removed from your list");
    } catch {
      toast.error("Failed to remove");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen pt-16">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-8">
          <MovieDetailSkeleton />
        </main>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="min-h-screen pt-16">
        <Header />
        <main className="mx-auto max-w-7xl px-4 py-16 text-center">
          <h1 className="font-display font-bold text-2xl text-cinematic-50 mb-4">Movie not found</h1>
          <p className="text-cinematic-400">The movie you're looking for doesn't exist.</p>
        </main>
      </div>
    );
  }

  const backdropUrl = getBackdropUrl(movie.backdrop_path);
  const posterUrl = getImageUrl(movie.poster_path, "w500");
  const year = formatYear(movie.release_date);
  const ratingStr = formatRating(movie.vote_average);
  const runtime = formatRuntime(movie.runtime);
  const genres = movie.genres.map((g) => g.name).join(", ");
  const directors = movie.crew.filter((c) => c.job === "Director").map((c) => c.name).join(", ");
  const topCast = movie.cast.slice(0, 8);

  return (
    <div className="min-h-screen pt-16">
      <Header />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative">
        <div className="relative h-[50vh] min-h-[400px] max-h-[600px]">
          <Image
            src={backdropUrl}
            alt=""
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-cinematic-950 via-cinematic-950/50 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-cinematic-950/30 to-cinematic-950" />

          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="relative w-full sm:w-48 lg:w-64 flex-shrink-0">
                  <Image
                    src={posterUrl}
                    alt={movie.title}
                    width={300}
                    height={450}
                    className="rounded-lg shadow-2xl shadow-black/50 object-cover w-full aspect-[2/3]"
                    sizes="(max-width: 640px) 192px, (max-width: 1024px) 256px, 256px"
                  />
                  <div className="absolute -bottom-3 -right-3 sm:bottom-3 sm:right-3">
                    <span className="px-3 py-1 bg-accent-600 text-white text-sm font-semibold rounded-full">
                      {ratingStr}
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0 text-cinematic-50">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-cinematic-400 mb-3">
                    <span>{year}</span>
                    <span>•</span>
                    <span>{runtime}</span>
                    {movie.genres.length > 0 && (
                      <>
                        <span>•</span>
                        <span>{movie.genres.slice(0, 3).map(g => g.name).join(", ")}</span>
                      </>
                    )}
                  </div>

                  <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl mb-3 line-clamp-1">
                    {movie.title}
                  </h1>

                  {movie.original_title && movie.original_title !== movie.title && (
                    <p className="text-cinematic-400 text-lg mb-4">{movie.original_title}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 mb-4">
                    {directors && (
                      <div className="flex items-center gap-1 text-sm text-cinematic-300">
                        <Ticket className="h-4 w-4" />
                        <span>Directed by {truncate(directors, 40)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    {isAuthenticated ? (
                      <button
                        onClick={() => setShowStatusModal(true)}
                        className="btn-primary flex items-center gap-2"
                      >
                        <Check className="h-4 w-4" />
                        Mark as Watched
                      </button>
                    ) : (
                      <button
                        onClick={() => router.push("/login")}
                        className="btn-primary flex items-center gap-2"
                      >
                        <Check className="h-4 w-4" />
                        Sign in to Track
                      </button>
                    )}
                    <button className="btn-secondary flex items-center gap-2">
                      <Share2 className="h-4 w-4" />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="border-b border-cinematic-800/50 mb-8">
            <nav className="flex gap-1" aria-label="Movie detail tabs">
              {[
                { id: "details", label: "Details" },
                { id: "cast", label: "Cast & Crew" },
                { id: "similar", label: "Similar Movies" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "px-4 py-3 text-sm font-medium rounded-t-lg transition-all",
                    activeTab === tab.id
                      ? "bg-cinematic-900 text-accent-400 border-b-2 border-accent-500"
                      : "text-cinematic-400 hover:text-cinematic-100 hover:bg-cinematic-800/50"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "details" && (
              <motion.div
                key="details"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8"
              >
                <section>
                  <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4">Overview</h2>
                  <p className="text-cinematic-300 leading-relaxed text-lg">{movie.overview || "No overview available."}</p>
                </section>

                <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: "Release Date", value: movie.release_date ? new Date(movie.release_date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "—", icon: Clock },
                    { label: "Runtime", value: runtime, icon: Clock },
                    { label: "Rating", value: `${ratingStr}/10 (${movie.vote_count?.toLocaleString() || 0} votes)`, icon: Star },
                    { label: "Popularity", value: movie.popularity?.toFixed(1) || "—", icon: Ticket },
                  ].map((item) => (
                    <div key={item.label} className="card p-4">
                      <div className="flex items-center gap-2 text-cinematic-400 mb-1">
                        <item.icon className="h-4 w-4" />
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <p className="text-cinematic-100 font-medium">{item.value}</p>
                    </div>
                  ))}
                </section>

                {movie.genres.length > 0 && (
                  <section>
                    <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-3">Genres</h2>
                    <div className="flex flex-wrap gap-2">
                      {movie.genres.map((genre) => (
                        <span key={genre.id} className="px-3 py-1 bg-cinematic-800 text-cinematic-300 rounded-full text-sm border border-cinematic-700">
                          {genre.name}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {activeTab === "cast" && (
              <motion.div
                key="cast"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8"
              >
                {directors && (
                  <section>
                    <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4">Director</h2>
                    <div className="flex flex-wrap gap-2">
                      {movie.crew.filter(c => c.job === "Director").map((director) => (
                        <div key={director.id} className="flex items-center gap-3 p-3 card min-w-[200px]">
                          {director.profile_path ? (
                            <Image src={getImageUrl(director.profile_path, "w185")} alt={director.name} width={60} height={90} className="rounded-lg object-cover" />
                          ) : (
                            <div className="w-16 h-24 bg-cinematic-800 rounded-lg flex items-center justify-center">
                              <Ticket className="h-8 w-8 text-cinematic-500" />
                            </div>
                          )}
                          <span className="font-medium text-cinematic-100">{director.name}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {topCast.length > 0 && (
                  <section>
                    <h2 className="font-display font-semibold text-xl text-cinematic-50 mb-4">Cast</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                      {topCast.map((actor) => (
                        <div key={actor.id} className="group">
                          <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-cinematic-800 mb-2">
                            {actor.profile_path ? (
                              <Image
                                src={getImageUrl(actor.profile_path, "w185")}
                                alt={actor.name}
                                fill
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                sizes="(max-width: 640px) 100px, (max-width: 1024px) 120px, 140px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Eye className="h-10 w-10 text-cinematic-600" />
                              </div>
                            )}
                          </div>
                          <p className="font-medium text-cinematic-100 text-sm line-clamp-1">{actor.name}</p>
                          {actor.character && (
                            <p className="text-cinematic-400 text-xs line-clamp-1">{actor.character}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </motion.div>
            )}

            {activeTab === "similar" && (
              <motion.div
                key="similar"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display font-semibold text-xl text-cinematic-50">Similar Movies</h2>
                  {recsLoading && <Loader2 className="h-5 w-5 animate-spin text-cinematic-400" />}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                  {recsLoading ? (
                    Array.from({ length: 10 }).map((_, i) => <MovieCardSkeleton key={i} variant="default" />)
                  ) : recommendations?.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-cinematic-400">
                      No similar movies found.
                    </div>
                  ) : (
                    recommendations?.map((movie, i) => (
                      <motion.div key={movie.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                        <MovieCard movie={movie} showReason onClick={() => router.push(`/movie/${movie.id}`)} />
                      </motion.div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.main>

      <StatusModal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        onSubmit={handleStatusSubmit}
        movie={movie}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        rating={rating}
        setRating={setRating}
        notes={notes}
        setNotes={setNotes}
        isSubmitting={markWatched.isPending}
      />

      {movie && isAuthenticated && (
        <ExistingStatusBanner
          movieId={movie.id}
          onRemove={handleRemove}
        />
      )}
    </div>
  );
}

function StatusModal({
  isOpen,
  onClose,
  onSubmit,
  movie,
  selectedStatus,
  setSelectedStatus,
  rating,
  setRating,
  notes,
  setNotes,
  isSubmitting,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => void;
  movie: any;
  selectedStatus: string;
  setSelectedStatus: (v: string) => void;
  rating: number;
  setRating: (v: number) => void;
  notes: string;
  setNotes: (v: string) => void;
  isSubmitting: boolean;
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="glass rounded-2xl border-cinematic-700 max-w-md w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 id="modal-title" className="font-display font-bold text-xl text-cinematic-50">
                    Mark "{movie.title}" as watched
                  </h2>
                  <p className="text-cinematic-400 text-sm mt-1">How did you feel about it?</p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg text-cinematic-400 hover:text-cinematic-100 hover:bg-cinematic-800/50 transition-colors"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-cinematic-300 mb-3">Status</label>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = selectedStatus === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setSelectedStatus(option.value)}
                          className={cn(
                            "p-3 rounded-lg border-2 transition-all flex flex-col items-center gap-2",
                            isSelected
                              ? "border-accent-500 bg-accent-500/10 text-accent-400"
                              : "border-cinematic-700 text-cinematic-300 hover:border-cinematic-600 hover:bg-cinematic-800/50"
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="text-sm font-medium">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(selectedStatus === "LIKED" || selectedStatus === "WATCHED") && (
                  <div>
                    <label className="block text-sm font-medium text-cinematic-300 mb-2">
                      Your rating: <span className="text-accent-400">{rating}/10</span>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full accent-accent-500"
                    />
                    <div className="flex justify-between text-xs text-cinematic-500 mt-1">
                      <span>1</span>
                      <span>10</span>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="notes" className="block text-sm font-medium text-cinematic-300 mb-2">
                    Notes (optional)
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="input resize-none"
                    placeholder="What did you think? (optional)"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={onClose}
                  className="btn-secondary flex-1"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  onClick={onSubmit}
                  className="btn-primary flex-1"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ExistingStatusBanner({ movieId, onRemove }: { movieId: string; onRemove: () => void }) {
  return null;
}

function MovieDetailSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-[50vh] min-h-[400px] bg-gradient-to-b from-cinematic-900 to-cinematic-950 animate-pulse" />
      <div className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="flex gap-6">
          <div className="w-48 h-72 bg-cinematic-800 rounded-lg animate-pulse flex-shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="h-12 w-3/4 bg-cinematic-800 rounded animate-pulse" />
            <div className="h-8 w-1/2 bg-cinematic-800 rounded animate-pulse" />
            <div className="h-4 w-full bg-cinematic-800 rounded animate-pulse" />
            <div className="flex gap-4">
              <div className="h-10 w-32 bg-cinematic-800 rounded animate-pulse" />
              <div className="h-10 w-32 bg-cinematic-800 rounded animate-pulse" />
            </div>
          </div>
        </div>
        <div className="h-8 w-32 bg-cinematic-800 rounded animate-pulse" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse space-y-2">
              <div className="h-4 w-24 bg-cinematic-800 rounded" />
              <div className="h-8 w-full bg-cinematic-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}