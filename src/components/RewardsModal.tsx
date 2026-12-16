"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, HelpCircle, Sparkles, X } from "lucide-react";
import {
  loadAnsweredVocabIds,
  loadEssayRecords,
  loadGoldSentences,
  loadOutlineDrafts,
  loadTypoBank,
  loadUserProgress,
} from "@/lib/storage";
import { XP_RULES, computeBadges, type BadgeStatus } from "@/lib/xp-rules";

export function RewardsModal({
  open,
  initialTab = "badges",
  onClose,
}: {
  open: boolean;
  initialTab?: "badges" | "xp";
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"badges" | "xp">(initialTab);
  const [badges, setBadges] = useState<BadgeStatus[]>([]);
  const [totalXp, setTotalXp] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const progress = loadUserProgress();
    const answered = loadAnsweredVocabIds();
    const goldSentences = loadGoldSentences();
    const outlines = loadOutlineDrafts();
    const essays = loadEssayRecords();
    const typos = loadTypoBank();

    setTotalXp(progress.total_xp);
    setBadges(
      computeBadges({
        progress,
        answeredVocabCount: Object.keys(answered).length,
        goldSentences,
        outlines,
        essays,
        typos,
      })
    );
  }, [open]);

  if (!open) return null;

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-xs sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[86dvh] w-full max-w-lg overflow-hidden rounded-3xl border-2 border-stone-200 bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div>
            <h2 className="text-lg font-black text-zinc-900">
              🏅 星章成就與 XP 計分表
            </h2>
            <p className="text-xs font-bold text-zinc-600">
              現時總分：{totalXp} XP · 已解鎖 {unlockedCount} / {badges.length} 個星章
            </p>
          </div>
          <button
            type="button"
            aria-label="關閉視窗"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-100 text-zinc-700 hover:bg-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 border-b border-stone-200 bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => setTab("badges")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl text-sm font-black transition-all ${
              tab === "badges"
                ? "bg-amber-400 text-zinc-950 shadow-[0_3px_0_0_#b45309]"
                : "bg-stone-100 text-zinc-700"
            }`}
          >
            <Award className="h-4 w-4" />
            我的星章 ({unlockedCount}/{badges.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("xp")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl text-sm font-black transition-all ${
              tab === "xp"
                ? "bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                : "bg-stone-100 text-zinc-700"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            XP 點樣計？
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto p-5">
          {tab === "badges" ? (
            badges.map((badge) => {
              const pct = Math.min(
                100,
                Math.round((badge.current / badge.target) * 100)
              );
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border-2 p-3.5 ${
                    badge.unlocked
                      ? "border-amber-300 bg-amber-50/80"
                      : "border-stone-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-xl shadow-xs">
                        {badge.emoji}
                      </span>
                      <div>
                        <p className="text-sm font-black text-zinc-900">
                          {badge.title}
                        </p>
                        <p className="text-xs font-semibold text-zinc-600">
                          {badge.description}
                        </p>
                      </div>
                    </div>
                    {badge.unlocked ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-black text-white">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        已解鎖
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-extrabold text-zinc-700">
                        {badge.current} / {badge.target}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-stone-200">
                    <div
                      className={`h-full rounded-full ${
                        badge.unlocked ? "bg-amber-400" : "bg-emerald-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-950">
                <Sparkles className="mr-1 inline h-4 w-4 text-emerald-600" />
                所有練習統一計算為 <strong>XP</strong>：答啱先會加分，答錯唔會扣分亦唔會誤加分（+0 XP）。
              </div>
              {XP_RULES.map((rule) => (
                <div
                  key={rule.action}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5"
                >
                  <div>
                    <p className="text-sm font-black text-zinc-900">
                      {rule.action}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-zinc-600">
                      {rule.detail}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                    {rule.reward}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
