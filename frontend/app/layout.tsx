import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, Syne } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-cinematic",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CineMind — Discover Movies by Taste",
  description: "A movie discovery engine that understands taste rather than genres. Describe what you want to watch in natural language.",
  keywords: ["movies", "film", "recommendations", "discovery", "taste", "cinema"],
  authors: [{ name: "CineMind" }],
  openGraph: {
    title: "CineMind — Discover Movies by Taste",
    description: "A movie discovery engine that understands taste rather than genres.",
    type: "website",
    locale: "en_US",
    siteName: "CineMind",
  },
  twitter: {
    card: "summary_large_image",
    title: "CineMind",
    description: "Discover movies by taste, not genre.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const fontVariables = `${inter.variable} ${spaceGrotesk.variable} ${syne.variable}`;

  return (
    <html lang="en" className={fontVariables}>
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
      </head>
      <body className="min-h-screen bg-cinematic-950 text-cinematic-50">
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            theme="dark"
            className="bg-cinematic-900 border-cinematic-800 text-cinematic-100"
            toastOptions={{
              style: {
                background: "rgba(24, 24, 27, 0.95)",
                border: "1px solid rgba(63, 63, 70, 0.5)",
                backdropFilter: "blur(8px)",
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}