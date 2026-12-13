"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  Camera,
  Flame,
  FolderArchive,
  Sparkles,
  Swords,
  WifiOff,
} from "lucide-react";
import {
  STORE_UPDATED_EVENT,
  loadUserProgress,
} from "@/lib/storage";
import type { UserProgress } from "@/types/composition";

const NAV_ITEMS = [
  { href: "/", label: "闖關訓練", icon: Swords },
  { href: "/grade", label: "拍照批改", icon: Camera },
  { href: "/review", label: "技巧複習", icon: BookOpenCheck },
  { href: "/archive", label: "素材檔案", icon: FolderArchive },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const refresh = () => setProgress(loadUserProgress());
    refresh();
    window.addEventListener(STORE_UPDATED_EVENT, refresh);

    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    return () => {
      window.removeEventListener(STORE_UPDATED_EVENT, refresh);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const missions = progress?.daily_missions_completed;
  const missionDoneCount = missions
    ? [missions.vocab, missions.rhetoric, missions.outline].filter(Boolean).length
    : 0;

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF9F6]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-lg font-black text-white shadow-[0_3px_0_0_#047857]">
              文
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-zinc-900">
                  呈分試作文特訓
                </span>
                <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 sm:inline-block">
                  P5-P6
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-500">
                {progress?.student_name || "子柔"}嘅每日 10 分鐘闖關（{missionDoneCount}/3 任務）
              </p>
            </div>
          </Link>

          {/* Desktop / iPad Landscape Navigation */}
          <nav className="hidden items-center gap-1.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition-all ${
                    active
                      ? "bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                      : "text-zinc-700 hover:bg-stone-200/70"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Gamification Badges */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isOffline && (
              <span
                title="目前離線中，可繼續複習已快取詞庫與金句"
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">離線溫習</span>
              </span>
            )}
            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-extrabold text-amber-700 sm:px-3">
              <Flame className="h-4 w-4 shrink-0 fill-amber-500 text-amber-500" />
              <span>{progress?.streak_days ?? 1} 天</span>
            </div>
            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-extrabold text-emerald-700 sm:px-3">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{progress?.total_xp ?? 120} XP</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 md:pb-10">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation (4 main tabs, >=48px touch targets) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-2 pt-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-zinc-500 hover:bg-stone-100"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? "text-emerald-600" : "text-zinc-400"}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
