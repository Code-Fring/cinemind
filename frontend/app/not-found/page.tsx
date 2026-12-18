import { motion } from "framer-motion";
import Link from "next/link";
import { Film, Search, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen pt-16 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <div className="mx-auto mb-6 p-4 bg-cinematic-900/50 rounded-full w-fit border border-cinematic-700">
          <Film className="h-16 w-16 text-cinematic-500" />
        </div>

        <h1 className="font-display font-bold text-5xl text-cinematic-50 mb-3">404</h1>
        <h2 className="font-display font-semibold text-2xl text-cinematic-50 mb-4">
          Page Not Found
        </h2>
        <p className="text-cinematic-400 mb-8 max-w-sm mx-auto">
          The page you're looking for doesn't exist. It might have been moved or never existed in the first place.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/" className="btn-primary flex items-center justify-center gap-2">
            <Home className="h-4 w-4" />
            Go Home
          </Link>
          <Link href="/search" className="btn-secondary flex items-center justify-center gap-2">
            <Search className="h-4 w-4" />
            Search Movies
          </Link>
        </div>
      </motion.div>
    </div>
  );
}