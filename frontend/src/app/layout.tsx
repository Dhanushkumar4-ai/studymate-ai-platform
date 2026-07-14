import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import ThemeInitializer from "@/components/ThemeInitializer";

export const metadata: Metadata = {
  title: "StudyMate AI — Intelligent Learning Platform",
  description:
    "AI-powered student learning platform with RAG-based Q&A, quiz generation, flashcards, study planner, and performance analytics.",
  keywords: ["AI", "education", "learning", "student", "quiz", "flashcards", "RAG"],
  authors: [{ name: "StudyMate AI" }],
  openGraph: {
    title: "StudyMate AI",
    description: "Your intelligent learning assistant",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeInitializer />
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              borderRadius: "12px",
              fontFamily: "Inter, sans-serif",
              fontSize: "14px",
              fontWeight: "500",
            },
          }}
        />
      </body>
    </html>
  );
}
