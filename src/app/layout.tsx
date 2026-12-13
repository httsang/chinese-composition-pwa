import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "呈分試中文作文闖關特訓 PWA",
  description:
    "香港小五、小六呈分試遊戲化中文作文特訓 PWA：詞彙升級、修辭積木、5 分鐘審題大綱、手寫作文拍照 AI 批改與離線溫習。",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "作文特訓",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#10B981",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-HK">
      <body className="min-h-dvh bg-[#FAF9F6] text-zinc-900 antialiased selection:bg-emerald-200 selection:text-emerald-950">
        <PwaRegister />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
