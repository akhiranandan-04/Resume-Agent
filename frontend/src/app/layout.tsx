import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resume Agent — AI Resume Optimizer That Beats Every ATS",
  description: "Autonomous AI agent that analyzes, rewrites, and optimizes your resume through iterative critic loops until it becomes ATS-optimized and interview-ready.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
        {/* Razorpay checkout — loaded in body for non-blocking */}
      </head>
      <body style={{ fontFamily: "'Inter', sans-serif" }}>
        {children}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://checkout.razorpay.com/v1/checkout.js" defer></script>
      </body>
    </html>
  );
}
