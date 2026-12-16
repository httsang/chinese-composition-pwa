"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Award,
  Blocks,
  Camera,
  CheckCircle2,
  Circle,
  ClipboardList,
  HelpCircle,
  Sparkles,
  Zap,
} from "lucide-react";
import { VocabFactory } from "@/components/training/VocabFactory";
import { RhetoricWorkshop } from "@/components/training/RhetoricWorkshop";
import { OutlineTrainer } from "@/components/training/OutlineTrainer";
import { RewardsModal } from "@/components/RewardsModal";
import { STORE_UPDATED_EVENT, loadUserProgress } from "@/lib/storage";
import type { UserProgress } from "@/types/composition";

type TrainingTab = "vocab" | "rhetoric" | "outline";

export default function TrainingHomePage() {
  const [activeTab, setActiveTab] = useState<TrainingTab>("vocab");
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [starUnlockBanner, setStarUnlockBanner] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [rewardsTab, setRewardsTab] = useState<"badges" | "xp">("badges");
  const arenaRef = useRef<HTMLElement>(null);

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
  const completedCount = [
    missions.vocab,
    missions.rhetoric,
    missions.outline,
  ].filter(Boolean).length;
  const pct = Math.round((completedCount / 3) * 100);

  const handleMissionComplete = () => {
    const latest = loadUserProgress();
    setProgress(latest);
    const m = latest.daily_missions_completed;
    if (m && m.vocab && m.rhetoric && m.outline) {
      setStarUnlockBanner(true);
    }
  };

  const handleSwitchMode = (tabId: TrainingTab) => {
    setActiveTab(tabId);
    arenaRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const tabs: Array<{
    id: TrainingTab;
    title: string;
    subtitle: string;
    taskRule: string;
    icon: React.ComponentType<{ className?: string }>;
    done: boolean;
    activeCardClass: string;
    inactiveCardClass: string;
    activeIconClass: string;
    inactiveIconClass: string;
    doneBadgeClass: string;
  }> = [
    {
      id: "vocab",
      title: "詞彙升級工廠",
      subtitle: "封鎖禁詞：有看聽好很",
      taskRule: "答啱 3 題過關",
      icon: Zap,
      done: missions.vocab,
      activeCardClass:
        "border-emerald-500 bg-emerald-50/40 shadow-[0_4px_0_0_#10b981]",
      inactiveCardClass:
        "border-emerald-200/80 bg-white/90 hover:border-emerald-400",
      activeIconClass: "bg-emerald-500 text-white",
      inactiveIconClass: "bg-emerald-100 text-emerald-700",
      doneBadgeClass: "bg-emerald-100 text-emerald-800",
    },
    {
      id: "rhetoric",
      title: "修辭積木工坊",
      subtitle: "6 大呈分試必考修辭",
      taskRule: "合成 1 句存金句",
      icon: Blocks,
      done: missions.rhetoric,
      activeCardClass:
        "border-orange-500 bg-orange-50/50 shadow-[0_4px_0_0_#f97316]",
      inactiveCardClass:
        "border-orange-200/80 bg-white/90 hover:border-orange-400",
      activeIconClass: "bg-orange-500 text-white",
      inactiveIconClass: "bg-orange-100 text-orange-700",
      doneBadgeClass: "bg-orange-100 text-orange-800",
    },
    {
      id: "outline",
      title: "5 分鐘審題大綱機",
      subtitle: "鳳頭→豬肚→豹尾",
      taskRule: "填完 4 格大綱",
      icon: ClipboardList,
      done: missions.outline,
      activeCardClass:
        "border-blue-500 bg-blue-50/50 shadow-[0_4px_0_0_#3b82f6]",
      inactiveCardClass:
        "border-blue-200/80 bg-white/90 hover:border-blue-400",
      activeIconClass: "bg-blue-500 text-white",
      inactiveIconClass: "bg-blue-100 text-blue-700",
      doneBadgeClass: "bg-blue-100 text-blue-800",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Daily 10-Minute Mission Hero Banner with Explicit 3-Task Checklist */}
      <section className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 p-4 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>香港高小呈分試 · 每日 10 分鐘闖關</span>
            </div>
            <h1 className="text-xl font-black tracking-tight sm:text-3xl">
              {progress?.student_name || "子柔"}，今日完成 3 關解鎖星章！
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setRewardsTab("badges");
                setRewardsOpen(true);
              }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-white/20 px-3.5 py-2 text-xs font-black text-white backdrop-blur-xs hover:bg-white/30 active:scale-95"
            >
              <Award className="h-4 w-4 text-amber-300" />
              星章牆
            </button>
            <button
              type="button"
              onClick={() => {
                setRewardsTab("xp");
                setRewardsOpen(true);
              }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-white/20 px-3.5 py-2 text-xs font-black text-white backdrop-blur-xs hover:bg-white/30 active:scale-95"
            >
              <HelpCircle className="h-4 w-4" />
              XP 計分表
            </button>
            <Link
              href="/grade"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 shadow-[0_3px_0_0_#b45309] transition-all hover:bg-amber-300 active:translate-y-0.5 sm:text-sm"
            >
              <Camera className="h-4 w-4" />
              影相批改作文
            </Link>
          </div>
        </div>

        {/* Explicit 3-Mission Progress Checklist */}
        <div className="mt-4 rounded-2xl bg-black/15 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
            <span>今日 3 關清單（集齊 3 勾解鎖「小狀元」星章 +50 XP）</span>
            <span className="shrink-0 tabular-nums">
              {completedCount} / 3 關（{pct}%）
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
              className="h-full rounded-full bg-amber-300"
            />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {tabs.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSwitchMode(t.id)}
                className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-extrabold transition-all active:scale-98 ${
                  t.done
                    ? "bg-white text-emerald-900"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {t.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-white/75" />
                  )}
                  <span className="truncate">
                    第{idx + 1}關：{t.title.replace("工廠", "").replace("工坊", "").replace("5 分鐘", "")}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-black ${
                    t.done
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-black/20 text-emerald-50"
                  }`}
                >
                  {t.done ? "已完成" : t.taskRule}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Star Badge Unlock Celebration */}
      {(starUnlockBanner || completedCount === 3) && (
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-white shadow-sm">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <p className="text-base font-black">
                🎉 已解鎖「今日作文小狀元」星章（+50 XP）！
              </p>
              <p className="text-xs font-bold text-amber-900">
                今日三項特訓全部打勾！點右邊睇下仲差邊幾個星章可以集齊。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setRewardsTab("badges");
              setRewardsOpen(true);
            }}
            className="min-h-[44px] rounded-2xl bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 shadow-[0_3px_0_0_#b45309]"
          >
            打開星章牆
          </button>
        </motion.div>
      )}

      {/* 3 Module A Mode Switcher Cards with explicit Completion Status */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[76px] items-center gap-3 rounded-3xl border-2 p-3.5 text-left transition-all active:scale-[0.98] ${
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
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-base font-black text-zinc-900">
                    {tab.title}
                  </span>
                  {tab.done ? (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black ${tab.doneBadgeClass}`}
                    >
                      ✓ 已過關
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-zinc-600">
                      {tab.taskRule}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs font-semibold text-zinc-600">
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Training Arena */}
      <section ref={arenaRef}>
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

      <RewardsModal
        open={rewardsOpen}
        initialTab={rewardsTab}
        onClose={() => setRewardsOpen(false)}
      />
    </div>
  );
}
