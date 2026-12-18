"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { SearchInput } from "./SearchInput";
import { useAuthStore, useUIStore } from "@/lib/store";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { Film, LogIn, User, Menu, X, Heart, History, Sparkles } from "lucide-react";

const navItems = [
  { href: "/", label: "Discover", icon: Sparkles },
  { href: "/history", label: "History", icon: History },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function Header() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useCurrentUser();
  const logout = useLogout();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const { token } = useAuthStore();

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-40 glass border-b border-cinematic-800/50"
    >
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2" aria-label="CineMind Home">
              <Film className="h-8 w-8 text-accent-500" aria-hidden="true" />
              <span className="font-display font-bold text-xl text-cinematic-100">CineMind</span>
            </Link>

            <div className="hidden md:flex md:items-center md:gap-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-accent-500/10 text-accent-400 border border-accent-500/20"
                        : "text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <SearchInput
              onSearch={(query) => {
                if (query.trim()) {
                  window.location.href = `/search?q=${encodeURIComponent(query)}`;
                }
              }}
              placeholder="What do you want to watch?"
              className="hidden md:block w-80"
            />

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                    pathname === "/profile"
                      ? "bg-accent-500/10 text-accent-400 border border-accent-500/20"
                      : "text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50"
                  )}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{user?.name || "Profile"}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-2 rounded-lg text-cinematic-400 hover:text-cinematic-100 hover:bg-cinematic-800/50 transition-colors"
                  aria-label="Sign out"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="btn-primary px-4 py-2 text-sm"
              >
                <LogIn className="h-4 w-4 mr-2" aria-hidden="true" />
                Sign In
              </Link>
            )}

            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden p-2 rounded-lg text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50 transition-colors"
              aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-cinematic-800/50 bg-cinematic-950/95 backdrop-blur-sm"
          >
            <nav className="px-4 py-4 space-y-2" aria-label="Mobile navigation">
              {navItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-all duration-200",
                      isActive
                        ? "bg-accent-500/10 text-accent-400 border border-accent-500/20"
                        : "text-cinematic-300 hover:text-cinematic-100 hover:bg-cinematic-800/50"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
              {!isAuthenticated && (
                <Link
                  href="/login"
                  onClick={() => setSidebarOpen(false)}
                  className="btn-primary w-full justify-center mt-2"
                >
                  <LogIn className="h-4 w-4 mr-2" aria-hidden="true" />
                  Sign In
                </Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}