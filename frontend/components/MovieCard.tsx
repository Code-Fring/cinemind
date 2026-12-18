"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { Image } from "next/image";
import { cn, formatYear, formatRating, formatRuntime, getImageUrl } from "@/lib/utils";
import type { Movie } from "@/lib/types";

interface MovieCardProps extends Omit<HTMLMotionProps<"article">, "children"> {
  movie: Movie;
  variant?: "default" | "compact" | "detail";
  showReason?: boolean;
  onClick?: () => void;
}

export function MovieCard({
  movie,
  variant = "default",
  showReason = false,
  onClick,
  className,
  ...props
}: MovieCardProps) {
  const posterUrl = getImageUrl(movie.poster_path, "w342");
  const year = formatYear(movie.release_date);
  const rating = formatRating(movie.vote_average);
  const runtime = formatRuntime(movie.runtime);
  const genres = movie.genres.slice(0, 3).map((g) => g.name).join(", ");

  const isInteractive = !!onClick;

  return (
    <motion.article
      className={cn(
        "group relative card-hover cursor-pointer",
        variant === "compact" && "aspect-[2/3]",
        variant === "detail" && "aspect-[2/3] max-w-md mx-auto",
        className
      )}
      whileHover={{ y: -8, scale: 1.02, transition: { duration: 0.3 } }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      {...props}
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-cinematic-800">
        <Image
          src={posterUrl}
          alt={movie.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          placeholder="blur"
          blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        />
        {movie.match_reason && showReason && (
          <div className="absolute inset-0 bg-gradient-to-t from-cinematic-950/90 via-transparent to-transparent p-4 flex flex-col justify-end opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <p className="text-sm text-cinematic-300 line-clamp-2">{movie.match_reason}</p>
          </div>
        )}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="px-2 py-1 bg-cinematic-900/80 backdrop-blur text-xs font-medium text-cinematic-100 rounded">
            {rating}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-2">
        <h3 className="font-cinematic font-semibold text-cinematic-100 line-clamp-1 group-hover:text-accent-400 transition-colors">
          {movie.title}
        </h3>

        <div className="flex items-center gap-3 text-sm text-cinematic-400">
          <span className="flex items-center gap-1">
            <span className="font-mono">{year}</span>
          </span>
          {runtime !== "—" && (
            <span className="flex items-center gap-1">
              <span>{runtime}</span>
            </span>
          )}
        </div>

        {genres && (
          <p className="text-xs text-cinematic-500 line-clamp-1">{genres}</p>
        )}

        {movie.match_reason && showReason && variant !== "compact" && (
          <p className="text-xs text-accent-400/80 line-clamp-2 mt-2">{movie.match_reason}</p>
        )}
      </div>
    </motion.article>
  );
}

export function MovieCardSkeleton({ variant = "default" }: { variant?: "default" | "compact" | "detail" }) {
  return (
    <article className={cn("card-hover", variant === "compact" && "aspect-[2/3]", variant === "detail" && "aspect-[2/3] max-w-md mx-auto")}>
      <div className="relative aspect-[2/3] overflow-hidden bg-cinematic-800">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-cinematic-800 via-cinematic-700 to-cinematic-800 bg-[length:200%_100%]" />
      </div>
      <div className="p-4 space-y-3">
        <div className="h-5 w-3/4 bg-cinematic-800 rounded animate-pulse" />
        <div className="h-4 w-1/2 bg-cinematic-800 rounded animate-pulse" />
        <div className="h-3 w-full bg-cinematic-800 rounded animate-pulse" />
      </div>
    </article>
  );
}