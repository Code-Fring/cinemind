import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRuntime(minutes?: number): string {
  if (!minutes) return "—";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

export function formatYear(date?: string): string {
  if (!date) return "—";
  return new Date(date).getFullYear().toString();
}

export function formatRating(rating?: number): string {
  if (rating === undefined || rating === null) return "—";
  return rating.toFixed(1);
}

export function formatNumber(num?: number): string {
  if (!num) return "—";
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "LIKED":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
    case "WATCHED":
      return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    case "DISLIKED":
      return "text-red-400 bg-red-400/10 border-red-400/20";
    case "SKIPPED":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";
    case "WATCHLIST":
      return "text-violet-400 bg-violet-400/10 border-violet-400/20";
    default:
      return "text-cinematic-400 bg-cinematic-400/10 border-cinematic-400/20";
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case "LIKED":
      return "Loved";
    case "WATCHED":
      return "Watched";
    case "DISLIKED":
      return "Disliked";
    case "SKIPPED":
      return "Skipped";
    case "WATCHLIST":
      return "Watchlist";
    default:
      return status;
  }
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length).trim() + "…";
}