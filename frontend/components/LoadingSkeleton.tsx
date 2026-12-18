"use client";

import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular" | "card";
  lines?: number;
}

export function Skeleton({
  className,
  variant = "text",
  lines = 1,
  ...props
}: SkeletonProps) {
  const baseStyles = "animate-pulse bg-cinematic-800 rounded";

  const variants = {
    text: "h-4 w-full",
    circular: "rounded-full",
    rectangular: "rounded-lg",
    card: "rounded-xl",
  };

  if (variant === "text" && lines > 1) {
    return (
      <div className={cn("space-y-2", className)} {...props}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className={cn(baseStyles, variants.text, i === lines - 1 && "w-3/4")} />
        ))}
      </div>
    );
  }

  return (
    <div className={cn(baseStyles, variants[variant], className)} {...props} />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-8 w-48 bg-cinematic-800 rounded" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
        {Array.from({ length: 20 }).map((_, i) => (
          <MovieCardSkeleton key={i} variant="default" />
        ))}
      </div>
    </div>
  );
}

export function MovieDetailSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-[50vh] min-h-[400px] bg-gradient-to-b from-cinematic-900 to-cinematic-950" />
      <div className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="flex gap-6">
          <div className="w-48 h-72 bg-cinematic-800 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="h-12 w-3/4 bg-cinematic-800 rounded" />
            <div className="h-8 w-1/2 bg-cinematic-800 rounded" />
            <div className="h-4 w-full bg-cinematic-800 rounded" />
            <div className="flex gap-4">
              <div className="h-10 w-32 bg-cinematic-800 rounded" />
              <div className="h-10 w-32 bg-cinematic-800 rounded" />
            </div>
          </div>
        </div>
        <div className="h-8 w-32 bg-cinematic-800 rounded" />
        <div className="grid gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-4 space-y-2">
              <div className="h-4 w-24 bg-cinematic-800 rounded" />
              <div className="h-8 w-full bg-cinematic-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MovieCardSkeleton({ variant = "default" }: { variant?: "default" | "compact" | "detail" }) {
  const baseClass = "card-hover";
  const variantClasses = {
    default: "",
    compact: "aspect-[2/3]",
    detail: "aspect-[2/3] max-w-md mx-auto",
  };

  return (
    <article className={`${baseClass} ${variantClasses[variant]}`}>
      <div className="relative aspect-[2/3] overflow-hidden bg-cinematic-800">
        <div className="absolute inset-0 bg-gradient-to-r from-cinematic-800 via-cinematic-700 to-cinematic-800 bg-[length:200%_100%]" />
      </div>
      <div className="p-4 space-y-3">
        <div className="h-5 w-3/4 bg-cinematic-800 rounded" />
        <div className="h-4 w-1/2 bg-cinematic-800 rounded" />
        <div className="h-3 w-full bg-cinematic-800 rounded" />
      </div>
    </article>
  );
}