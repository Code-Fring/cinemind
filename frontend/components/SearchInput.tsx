"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Loader2, Sparkles } from "lucide-react";
import { cn, debounce } from "@/lib/utils";
import { useMovieStore } from "@/lib/store";

interface SearchInputProps {
  onSearch: (query: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

export function SearchInput({
  onSearch,
  placeholder = "Describe what you want to watch...",
  className,
  autoFocus = false,
}: SearchInputProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches] = useMovieStore((state) => state.recentSearches);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const debouncedSearch = useCallback(
    debounce((q: string) => {
      if (q.trim()) onSearch(q.trim());
    }, 300),
    [onSearch]
  );

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    debouncedSearch(value);
    setShowSuggestions(value.length > 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
      setShowSuggestions(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    onSearch(suggestion);
    setShowSuggestions(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "relative w-full max-w-3xl",
        isFocused && "max-w-4xl",
        className
      )}
    >
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <label htmlFor="search" className="sr-only">
            Movie search
          </label>
          <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
            <Search className={cn(
              "h-5 w-5 text-cinematic-400 transition-colors",
              isFocused && "text-accent-400"
            )} />
          </div>
          <input
            ref={inputRef}
            id="search"
            type="text"
            value={query}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              setIsFocused(false);
              setTimeout(() => setShowSuggestions(false), 200);
            }}
            placeholder={placeholder}
            className={cn(
              "input pl-12 pr-14 py-4 text-lg",
              isFocused && "bg-cinematic-900 border-accent-500/50 shadow-lg shadow-accent-500/10"
            )}
            autoComplete="off"
            autoFocus={autoFocus}
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute inset-y-0 right-10 flex items-center px-3 text-cinematic-400 hover:text-cinematic-100 transition-colors"
              aria-label="Clear search"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <Sparkles className="h-5 w-5 text-accent-400/60 animate-pulse" />
          </div>
        </div>
      </form>

      <AnimatePresence>
        {showSuggestions && (query || recentSearches.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full left-0 right-0 mt-2 glass rounded-xl border-cinematic-700 shadow-2xl overflow-hidden z-50"
            role="listbox"
          >
            {query && recentSearches.length > 0 && (
              <div className="p-3 border-b border-cinematic-800">
                <p className="text-xs font-medium text-cinematic-400 uppercase tracking-wider mb-2">
                  Recent searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.slice(0, 5).map((search) => (
                    <button
                      key={search}
                      onClick={() => handleSuggestionClick(search)}
                      className="px-3 py-1.5 text-sm text-cinematic-300 hover:text-cinematic-100 bg-cinematic-800/50 rounded-full transition-colors"
                      role="option"
                    >
                      {search}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {query && (
              <div className="p-3 border-t border-cinematic-800">
                <button
                  onClick={() => onSearch(query)}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50 rounded-lg transition-colors"
                  role="option"
                >
                  <Search className="h-4 w-4 text-accent-400 flex-shrink-0" />
                  <span>Search for "{query}"</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}