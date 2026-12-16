"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  Wand2,
  XCircle,
} from "lucide-react";
import { VOCAB_CHALLENGES, VOCAB_LEVEL_META } from "@/lib/vocab-bank";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic } from "@/lib/speech";
import {
  addGoldSentence,
  addXpAndTouchStreak,
  appendAiVocabChallenges,
  getTodayStr,
  loadAiVocabChallenges,
  loadAnsweredVocabIds,
  loadVocabLevel,
  markVocabAnswered,
  recordSkillPractice,
  saveVocabLevel,
} from "@/lib/storage";
import type { VocabChallenge, VocabLevel } from "@/types/composition";

const LEVELS: VocabLevel[] = ["basic", "standard", "advanced"];

function dailyRotateOffset(dateStr: string, length: number): number {
  if (!dateStr || length <= 1) return 0;
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) % 997;
  }
  return hash % length;
}

function buildOrderedIds(
  pool: VocabChallenge[],
  answeredMap: Record<string, string>,
  today: string
): string[] {
  if (pool.length === 0) return [];
  const offset = dailyRotateOffset(today, pool.length);
  const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
  const unseen = rotated.filter((c) => !answeredMap[c.id]);
  const olderDays = rotated.filter(
    (c) => answeredMap[c.id] && answeredMap[c.id] !== today
  );
  const doneToday = rotated.filter((c) => answeredMap[c.id] === today);
  return [...unseen, ...olderDays, ...doneToday].map((c) => c.id);
}

export function VocabFactory({
  onMissionComplete,
}: {
  onMissionComplete?: () => void;
}) {
  const [level, setLevel] = useState<VocabLevel>("basic");
  const [today, setToday] = useState("");
  const [aiChallenges, setAiChallenges] = useState<VocabChallenge[]>([]);
  const [answeredMap, setAnsweredMap] = useState<Record<string, string>>({});
  const [queueIds, setQueueIds] = useState<string[]>(() =>
    VOCAB_CHALLENGES.filter((c) => c.level === "basic").map((c) => c.id)
  );
  const [index, setIndex] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [lastEarnedXp, setLastEarnedXp] = useState<number | null>(null);
  const [solvedTodaySession, setSolvedTodaySession] = useState(0);
  const [comboPopKey, setComboPopKey] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<string | null>(null);
  const [savedGold, setSavedGold] = useState(false);

  useEffect(() => {
    const t = getTodayStr();
    const lv = loadVocabLevel();
    const ai = loadAiVocabChallenges();
    const ans = loadAnsweredVocabIds();
    const pool = [...ai, ...VOCAB_CHALLENGES].filter((c) => c.level === lv);

    setToday(t);
    setLevel(lv);
    setAiChallenges(ai);
    setAnsweredMap(ans);
    setQueueIds(buildOrderedIds(pool, ans, t));
    setIndex(0);
  }, []);

  const challengeById = useMemo(() => {
    const map = new Map<string, VocabChallenge>();
    for (const c of [...aiChallenges, ...VOCAB_CHALLENGES]) {
      map.set(c.id, c);
    }
    return map;
  }, [aiChallenges]);

  const orderedChallenges = useMemo(() => {
    const resolved = queueIds
      .map((id) => challengeById.get(id))
      .filter((c): c is VocabChallenge => Boolean(c && c.level === level));
    if (resolved.length > 0) return resolved;
    return [...aiChallenges, ...VOCAB_CHALLENGES].filter(
      (c) => c.level === level
    );
  }, [queueIds, challengeById, level, aiChallenges]);

  const countByLevel = useMemo(() => {
    const combined = [...aiChallenges, ...VOCAB_CHALLENGES];
    return {
      basic: combined.filter((c) => c.level === "basic").length,
      standard: combined.filter((c) => c.level === "standard").length,
      advanced: combined.filter((c) => c.level === "advanced").length,
    };
  }, [aiChallenges]);

  const doneTodayInLevel = useMemo(() => {
    if (!today) return 0;
    return orderedChallenges.filter((c) => answeredMap[c.id] === today).length;
  }, [orderedChallenges, answeredMap, today]);

  const safeIndex =
    orderedChallenges.length > 0 ? index % orderedChallenges.length : 0;
  const challenge = orderedChallenges[safeIndex] || VOCAB_CHALLENGES[0];
  const selectedCard =
    challenge.cards.find((c) => c.id === selectedCardId) || null;

  const handleSwitchLevel = (nextLevel: VocabLevel) => {
    const pool = [...aiChallenges, ...VOCAB_CHALLENGES].filter(
      (c) => c.level === nextLevel
    );
    setLevel(nextLevel);
    saveVocabLevel(nextLevel);
    setQueueIds(buildOrderedIds(pool, answeredMap, today));
    setIndex(0);
    setSelectedCardId(null);
    setLastEarnedXp(null);
    setFlippedIds({});
    setSavedGold(false);
    setGenMessage(null);
  };

  const renderHighlightedSentence = () => {
    const parts = challenge.plain_sentence.split(challenge.highlight_segment);
    if (parts.length < 2) return challenge.plain_sentence;
    return (
      <>
        {parts[0]}
        <span className="mx-1 inline-flex items-center rounded-lg border-2 border-red-300 bg-red-100 px-2 py-0.5 font-black text-red-600 line-through decoration-2">
          {challenge.highlight_segment}
        </span>
        {parts.slice(1).join(challenge.highlight_segment)}
      </>
    );
  };

  const handleSelectCard = (cardId: string) => {
    if (selectedCardId) return;
    const card = challenge.cards.find((c) => c.id === cardId);
    if (!card) return;

    setSelectedCardId(cardId);
    setFlippedIds((prev) => ({ ...prev, [cardId]: true }));
    setSavedGold(false);

    if (card.is_best) {
      const nextCombo = combo + 1;
      const nextSolved = solvedTodaySession + 1;
      const earned = card.bonus_xp + nextCombo * 5;
      setCombo(nextCombo);
      setComboPopKey((k) => k + 1);
      setLastEarnedXp(earned);
      setSolvedTodaySession(nextSolved);

      const nextAnswered = markVocabAnswered(challenge.id);
      setAnsweredMap(nextAnswered);

      triggerHaptic([15, 30, 15]);
      fireCelebration(nextSolved >= 3 ? "big" : "small");

      const missionDone = nextSolved >= 3;
      addXpAndTouchStreak(earned, missionDone ? "vocab" : undefined);
      recordSkillPractice({
        category: "詞彙升級",
        skill_name: "消除禁用詞（有、看、聽、好、很）",
        example_sentence: card.upgraded_sentence,
      });

      if (missionDone) {
        onMissionComplete?.();
      }
    } else {
      // 答錯時即時歸零 Combo 及清楚標示今題 +0 XP，絕唔顯示上題得分誤導小朋友
      setCombo(0);
      setLastEarnedXp(0);
      triggerHaptic(60);
    }
  };

  const handleRetryCurrent = () => {
    setSelectedCardId(null);
    setLastEarnedXp(null);
    setFlippedIds({});
    setSavedGold(false);
  };

  const handleNext = () => {
    setSelectedCardId(null);
    setLastEarnedXp(null);
    setFlippedIds({});
    setSavedGold(false);
    setIndex((prev) => (prev + 1) % Math.max(1, orderedChallenges.length));
  };

  const handleGenerateNewQuestions = async () => {
    setGenerating(true);
    setGenMessage(null);
    try {
      const res = await fetch("/api/generate-drills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "vocab",
          level,
          existingPrompts: orderedChallenges.map((c) => c.plain_sentence),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "生成新題失敗");
      }
      const created = (data.challenges || []) as VocabChallenge[];
      if (created.length === 0) {
        throw new Error("未收到有效新題目，請再試一次。");
      }
      const updated = appendAiVocabChallenges(created);
      setAiChallenges(updated);
      const newIds = created.map((c) => c.id);
      setQueueIds((prev) => [
        ...newIds,
        ...prev.filter((id) => !newIds.includes(id)),
      ]);
      setIndex(0);
      setSelectedCardId(null);
      setLastEarnedXp(null);
      setFlippedIds({});
      setSavedGold(false);
      setGenMessage(
        `✨ 已為「${VOCAB_LEVEL_META[level].shortLabel}」新增 ${created.length} 條全新題目！`
      );
      fireCelebration("small");
    } catch (err) {
      setGenMessage(
        err instanceof Error ? err.message : "暫時未能生成新題目，請稍後再試。"
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGold = () => {
    if (!selectedCard || !selectedCard.is_best) return;
    addGoldSentence({
      scene: challenge.scene,
      sentence: selectedCard.upgraded_sentence,
      technique: `詞彙升級（${VOCAB_LEVEL_META[level].shortLabel} · 替換「${challenge.banned_word}」）`,
      vocab_highlights: [selectedCard.high_word],
      source: "精選範句",
    });
    setSavedGold(true);
    triggerHaptic(15);
  };

  const bestCard = challenge.cards.find((c) => c.is_best) || challenge.cards[0];

  return (
    <div className="space-y-4">
      {/* 3-Level Difficulty Switcher + AI New Questions Button (Green Theme) */}
      <div className="space-y-3 rounded-3xl border-2 border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-black text-emerald-900">
              揀選適合程度（共有 {VOCAB_CHALLENGES.length + aiChallenges.length} 題，每日優先派新題）
            </p>
            <p className="text-xs font-semibold text-zinc-600">
              {VOCAB_LEVEL_META[level].desc}
            </p>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateNewQuestions()}
            className="flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-[0_3px_0_0_#065f46] transition-all hover:bg-emerald-700 active:translate-y-0.5 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            出 3 條新題
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {LEVELS.map((lv) => {
            const meta = VOCAB_LEVEL_META[lv];
            const active = lv === level;
            return (
              <button
                key={lv}
                type="button"
                onClick={() => handleSwitchLevel(lv)}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-2 text-center transition-all active:scale-95 ${
                  active
                    ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                    : "border-emerald-100 bg-[#FAF9F6] text-zinc-800 hover:border-emerald-300"
                }`}
              >
                <span className="text-xs font-black sm:text-sm">
                  {meta.label}
                </span>
                <span
                  className={`text-[11px] font-bold ${
                    active ? "text-emerald-50" : "text-zinc-600"
                  }`}
                >
                  {countByLevel[lv]} 題
                </span>
              </button>
            );
          })}
        </div>

        {genMessage && (
          <p className="rounded-2xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
            {genMessage}
          </p>
        )}
      </div>

      {/* Unified XP & Combo Bar — NEVER shows previous question's +XP/Combo when wrong! */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-2xl bg-emerald-100 px-3 py-1.5 text-sm font-black text-emerald-900">
            禁詞封鎖：「{challenge.banned_word}」
          </div>
          <span className="text-xs font-bold text-zinc-700">
            第 {safeIndex + 1}/{orderedChallenges.length} 題 · 今日過關進度{" "}
            {Math.min(3, solvedTodaySession)}/3 題（已答 {doneTodayInLevel} 題）
          </span>
        </div>

        <div className="flex items-center gap-2">
          <AnimatePresence mode="wait">
            {combo > 0 && lastEarnedXp !== 0 && (
              <motion.div
                key={comboPopKey}
                initial={{ scale: 0.6, y: 8, opacity: 0 }}
                animate={{ scale: 1.05, y: 0, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 18 }}
                className="flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white shadow-sm"
              >
                <Flame className="h-3.5 w-3.5 fill-white" />
                <span>連對 {combo} 題</span>
              </motion.div>
            )}
          </AnimatePresence>

          {lastEarnedXp !== null && (
            <div
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${
                lastEarnedXp > 0
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>今題 {lastEarnedXp > 0 ? `+${lastEarnedXp}` : "+0"} XP</span>
            </div>
          )}
        </div>
      </div>

      {/* Plain Sentence Card */}
      <div className="rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-900">
              原句（{challenge.scene}）
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${VOCAB_LEVEL_META[level].badgeClass}`}
            >
              {VOCAB_LEVEL_META[level].shortLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => speakChinese(challenge.plain_sentence, "zh-HK")}
            className="flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100 active:scale-95"
          >
            <Volume2 className="h-4 w-4" />
            朗讀原句
          </button>
        </div>
        <p className="text-xl font-bold leading-relaxed text-zinc-900 sm:text-2xl">
          {renderHighlightedSentence()}
        </p>
        <p className="mt-2 text-xs font-semibold text-zinc-700">
          揀一張最貼切嘅升級卡牌替換紅色禁詞（可先按「讀音」聽發音或按「詞義」睇意思）。
        </p>
      </div>

      {/* 3 Upgrade Cards — Enlarged >=44px 讀音 & 詞義 buttons, unified 詞義 label, high contrast */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {challenge.cards.map((card) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const isPicked = selectedCardId === card.id;
          const borderStyle = isPicked
            ? card.is_best
              ? "border-emerald-500 ring-4 ring-emerald-100"
              : "border-red-400 ring-4 ring-red-100"
            : "border-stone-200 hover:border-emerald-400";

          return (
            <div key={card.id} className="perspective-1000">
              <motion.div
                whileTap={{ scale: 0.98 }}
                animate={
                  isPicked && !card.is_best
                    ? { x: [0, -8, 8, -6, 6, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.35 }}
                className={`relative min-h-[224px] w-full rounded-3xl border-2 bg-white p-4 shadow-sm transition-colors ${borderStyle}`}
              >
                <div className="flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-900">
                        {card.low_word} → 升級
                      </span>
                    </div>

                    {/* Large >=44px 讀音 & 詞義 action row */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-label={`朗讀 ${card.high_word}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          speakChinese(card.high_word, "zh-HK", 0.88);
                          triggerHaptic(10);
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-900 hover:bg-emerald-200 active:scale-95"
                      >
                        <Volume2 className="h-4 w-4 shrink-0" />
                        讀音
                      </button>
                      <button
                        type="button"
                        aria-pressed={isFlipped}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFlippedIds((prev) => ({
                            ...prev,
                            [card.id]: !prev[card.id],
                          }));
                        }}
                        className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition-all active:scale-95 ${
                          isFlipped
                            ? "bg-amber-200 text-amber-950"
                            : "bg-stone-200/80 text-zinc-800 hover:bg-stone-200"
                        }`}
                      >
                        <BookOpen className="h-4 w-4 shrink-0" />
                        詞義
                      </button>
                    </div>

                    <AnimatePresence mode="wait">
                      {!isFlipped ? (
                        <motion.div
                          key="front"
                          initial={{ rotateY: -90, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={{ rotateY: 90, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="mt-4 text-center"
                        >
                          <p className="text-xl font-black text-emerald-800 sm:text-2xl">
                            {card.high_word}
                          </p>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="back"
                          initial={{ rotateY: 90, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={{ rotateY: -90, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="mt-3 rounded-2xl bg-emerald-50 p-3"
                        >
                          <p className="text-sm font-black text-emerald-900">
                            {card.high_word}
                          </p>
                          <p className="mt-1 text-xs font-semibold leading-relaxed text-zinc-800">
                            {card.meaning}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(selectedCardId)}
                    onClick={() => handleSelectCard(card.id)}
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-sm font-black transition-all active:translate-y-0.5 disabled:cursor-default disabled:opacity-80 ${
                      isPicked
                        ? card.is_best
                          ? "bg-emerald-500 text-white"
                          : "bg-red-500 text-white"
                        : "bg-zinc-900 text-white shadow-[0_3px_0_0_#3f3f46] hover:bg-emerald-600 hover:shadow-[0_3px_0_0_#047857]"
                    }`}
                  >
                    {isPicked
                      ? card.is_best
                        ? "✅ 答啱咗！"
                        : "❌ 唔係呢張"
                      : "選用呢張卡牌"}
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {selectedCard && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className={`rounded-3xl border-2 p-5 ${
              selectedCard.is_best
                ? "border-emerald-300 bg-emerald-50"
                : "border-red-300 bg-red-50"
            }`}
          >
            <div className="flex items-start gap-3">
              {selectedCard.is_best ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-500" />
              )}
              <div className="flex-1 space-y-2.5">
                <p
                  className={`text-base font-black ${
                    selectedCard.is_best ? "text-emerald-900" : "text-red-900"
                  }`}
                >
                  {selectedCard.is_best
                    ? `答啱咗！獲得 +${lastEarnedXp ?? selectedCard.bonus_xp} XP（基本 +${selectedCard.bonus_xp}，連對獎勵 +${combo * 5}）`
                    : `答錯咗（今題 +0 XP）：「${selectedCard.high_word}」嘅意思係「${selectedCard.meaning}」，唔啱配呢句。睇睇正確示範：`}
                </p>
                <p className="rounded-2xl bg-white/95 p-3.5 text-base font-bold leading-relaxed text-emerald-950">
                  {selectedCard.is_best
                    ? selectedCard.upgraded_sentence
                    : bestCard.upgraded_sentence}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      speakChinese(
                        selectedCard.is_best
                          ? selectedCard.upgraded_sentence
                          : bestCard.upgraded_sentence,
                        "zh-HK",
                        0.88
                      )
                    }
                    className="flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-emerald-300 bg-white px-4 py-2 text-xs font-black text-emerald-900 hover:bg-emerald-100 active:scale-95"
                  >
                    <Volume2 className="h-4 w-4" />
                    再聽一次 A 級句子
                  </button>

                  {selectedCard.is_best ? (
                    <button
                      type="button"
                      onClick={handleSaveGold}
                      className="min-h-[46px] rounded-2xl border border-emerald-300 bg-white px-4 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
                    >
                      {savedGold ? "✅ 已收入金句庫" : "⭐ 收入我的金句庫"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRetryCurrent}
                      className="flex min-h-[46px] items-center gap-1.5 rounded-2xl border border-red-300 bg-white px-4 py-2 text-xs font-extrabold text-red-700 hover:bg-red-100"
                    >
                      <RotateCcw className="h-4 w-4" />
                      再試一次這題
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleNext}
                    className="ml-auto flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-emerald-600 px-6 py-2.5 text-sm font-black text-white shadow-[0_4px_0_0_#065f46] transition-all hover:bg-emerald-700 active:translate-y-0.5"
                  >
                    下一題
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
