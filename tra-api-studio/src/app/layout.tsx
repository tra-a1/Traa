import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TRA API Studio — Developer Platform",
  description: "Generate, manage, test, and monitor your TRA API keys.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
