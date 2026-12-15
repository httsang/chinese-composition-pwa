"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Award,
  Blocks,
  Camera,
  CheckCircle2,
  ClipboardList,
  Sparkles,
  Zap,
} from "lucide-react";
import { VocabFactory } from "@/components/training/VocabFactory";
import { RhetoricWorkshop } from "@/components/training/RhetoricWorkshop";
import { OutlineTrainer } from "@/components/training/OutlineTrainer";
import { STORE_UPDATED_EVENT, loadUserProgress } from "@/lib/storage";
import type { UserProgress } from "@/types/composition";

type TrainingTab = "vocab" | "rhetoric" | "outline";

export default function TrainingHomePage() {
  const [activeTab, setActiveTab] = useState<TrainingTab>("vocab");
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [starUnlockBanner, setStarUnlockBanner] = useState(false);

  useEffect(() => {
    const refresh = () => setProgress(loadUserProgress());
    refresh();
    window.addEventListener(STORE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(STORE_UPDATED_EVENT, refresh);
  }, []);

  const missions = progress?.daily_missions_completed || {
    date: "",
    vocab: false,
    rhetoric: false,
    outline: false,
  };
  const completedCount = [missions.vocab, missions.rhetoric, missions.outline].filter(
    Boolean
  ).length;
  const pct = Math.round((completedCount / 3) * 100);

  const handleMissionComplete = () => {
    const latest = loadUserProgress();
    setProgress(latest);
    const m = latest.daily_missions_completed;
    if (m && m.vocab && m.rhetoric && m.outline) {
      setStarUnlockBanner(true);
    }
  };

  const tabs: Array<{
    id: TrainingTab;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    done: boolean;
    activeCardClass: string;
    inactiveCardClass: string;
    activeIconClass: string;
    inactiveIconClass: string;
    doneIconClass: string;
  }> = [
    {
      id: "vocab",
      title: "詞彙升級工廠",
      subtitle: "封鎖禁詞：有看聽好很",
      icon: Zap,
      done: missions.vocab,
      activeCardClass:
        "border-emerald-500 bg-emerald-50/40 shadow-[0_4px_0_0_#10b981]",
      inactiveCardClass: "border-emerald-200/80 bg-white/90 hover:border-emerald-400",
      activeIconClass: "bg-emerald-500 text-white",
      inactiveIconClass: "bg-emerald-100 text-emerald-700",
      doneIconClass: "text-emerald-600",
    },
    {
      id: "rhetoric",
      title: "修辭積木工坊",
      subtitle: "6 大呈分試必考修辭",
      icon: Blocks,
      done: missions.rhetoric,
      activeCardClass:
        "border-orange-500 bg-orange-50/50 shadow-[0_4px_0_0_#f97316]",
      inactiveCardClass: "border-orange-200/80 bg-white/90 hover:border-orange-400",
      activeIconClass: "bg-orange-500 text-white",
      inactiveIconClass: "bg-orange-100 text-orange-700",
      doneIconClass: "text-orange-600",
    },
    {
      id: "outline",
      title: "5 分鐘審題大綱機",
      subtitle: "鳳頭→豬肚→豹尾",
      icon: ClipboardList,
      done: missions.outline,
      activeCardClass:
        "border-blue-500 bg-blue-50/50 shadow-[0_4px_0_0_#3b82f6]",
      inactiveCardClass: "border-blue-200/80 bg-white/90 hover:border-blue-400",
      activeIconClass: "bg-blue-500 text-white",
      inactiveIconClass: "bg-blue-100 text-blue-700",
      doneIconClass: "text-blue-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Daily 10-Minute Mission Hero Banner */}
      <section className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>香港高小呈分試 · 每日 10 分鐘微練習</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              {progress?.student_name || "子柔"}，今日衝刺 A 級文采！
            </h1>
            <p className="text-sm font-medium text-emerald-50">
              擊破四大痛點：詞彙貧乏、流水帳、有景無情、錯別字多
            </p>
          </div>

          <Link
            href="/grade"
            className="flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-black text-zinc-950 shadow-[0_4px_0_0_#b45309] transition-all hover:bg-amber-300 active:translate-y-0.5"
          >
            <Camera className="h-5 w-5" />
            影相批改手寫作文
          </Link>
        </div>

        {/* Daily Progress Bar */}
        <div className="mt-5 rounded-2xl bg-black/15 p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
            <span>今日特訓進度（完成 3 關解鎖星章）</span>
            <span>
              {completedCount} / 3 關（{pct}%）
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/25">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
              className="h-full rounded-full bg-amber-300"
            />
          </div>
        </div>
      </section>

      {/* Star Badge Unlock Celebration */}
      {(starUnlockBanner || completedCount === 3) && (
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center gap-3 rounded-3xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-white shadow-sm">
            <Award className="h-7 w-7" />
          </div>
          <div>
            <p className="text-base font-black">
              🎉 恭喜解鎖「今日作文小狀元」星章！
            </p>
            <p className="text-xs font-bold text-amber-800">
              三項每日 10 分鐘特訓全部達標，可以去「技巧複習」玩 1 分鐘錯字通緝令或影相批改作文！
            </p>
          </div>
        </motion.div>
      )}

      {/* 3 Module A Mode Switcher Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[72px] items-center gap-3.5 rounded-3xl border-2 p-4 text-left transition-all active:scale-[0.98] ${
                active ? tab.activeCardClass : tab.inactiveCardClass
              }`}
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  active ? tab.activeIconClass : tab.inactiveIconClass
                }`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-base font-black text-zinc-900">
                    {tab.title}
                  </span>
                  {tab.done && (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${tab.doneIconClass}`}
                    />
                  )}
                </div>
                <p className="truncate text-xs font-semibold text-zinc-500">
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Training Arena */}
      <section>
        {activeTab === "vocab" && (
          <VocabFactory onMissionComplete={handleMissionComplete} />
        )}
        {activeTab === "rhetoric" && (
          <RhetoricWorkshop onMissionComplete={handleMissionComplete} />
        )}
        {activeTab === "outline" && (
          <OutlineTrainer onMissionComplete={handleMissionComplete} />
        )}
      </section>
    </div>
  );
}
