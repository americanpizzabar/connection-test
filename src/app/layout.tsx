import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Multi-DB Test WebApp",
  description:
    "Login + multi-database (Turso / Neon) + Cloudflare R2 test application",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
