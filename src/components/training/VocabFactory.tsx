"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { VOCAB_CHALLENGES } from "@/lib/seed-data";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic } from "@/lib/speech";
import {
  addGoldSentence,
  addXpAndTouchStreak,
  recordSkillPractice,
} from "@/lib/storage";

export function VocabFactory({ onMissionComplete }: { onMissionComplete?: () => void }) {
  const [index, setIndex] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [literaryScore, setLiteraryScore] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [comboPopKey, setComboPopKey] = useState(0);

  const challenge = VOCAB_CHALLENGES[index];
  const selectedCard = challenge.cards.find((c) => c.id === selectedCardId) || null;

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

    if (card.is_best) {
      const nextCombo = combo + 1;
      const nextSolved = solvedCount + 1;
      setCombo(nextCombo);
      setComboPopKey((k) => k + 1);
      setLiteraryScore((s) => s + card.bonus_xp + nextCombo * 5);
      setSolvedCount(nextSolved);

      triggerHaptic([15, 30, 15]);
      fireCelebration(nextSolved >= 3 ? "big" : "small");

      const missionDone = nextSolved >= 3;
      addXpAndTouchStreak(
        card.bonus_xp + nextCombo * 5,
        missionDone ? "vocab" : undefined
      );
      recordSkillPractice({
        category: "詞彙升級",
        skill_name: "消除禁用詞（有、看、聽、好、很）",
        example_sentence: card.upgraded_sentence,
      });

      if (missionDone) {
        onMissionComplete?.();
      }
    } else {
      setCombo(0);
      triggerHaptic(60);
    }
  };

  const handleNext = () => {
    setSelectedCardId(null);
    setFlippedIds({});
    setIndex((prev) => (prev + 1) % VOCAB_CHALLENGES.length);
  };

  const handleSaveGold = () => {
    if (!selectedCard || !selectedCard.is_best) return;
    addGoldSentence({
      scene: challenge.scene,
      sentence: selectedCard.upgraded_sentence,
      technique: `詞彙升級（替換「${challenge.banned_word}」）`,
      vocab_highlights: [selectedCard.high_word],
      source: "精選範句",
    });
    triggerHaptic(15);
  };

  return (
    <div className="space-y-5">
      {/* Literary Value & Combo Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-100 px-3 py-1.5 text-sm font-black text-amber-800">
            禁詞封鎖：「{challenge.banned_word}」
          </div>
          <span className="text-xs font-bold text-zinc-500">
            第 {index + 1} / {VOCAB_CHALLENGES.length} 關 · 今日已升級 {solvedCount} 句
          </span>
        </div>

        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait">
            {combo > 0 && (
              <motion.div
                key={comboPopKey}
                initial={{ scale: 0.6, y: 8, opacity: 0 }}
                animate={{ scale: 1.08, y: 0, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 18 }}
                className="flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white shadow-sm"
              >
                <Flame className="h-3.5 w-3.5 fill-white" />
                <span>Combo +{combo}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>文采值 +{literaryScore}</span>
          </div>
        </div>
      </div>

      {/* Plain Sentence Card */}
      <div className="rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-2 flex items-center justify-between">
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-zinc-600">
            平淡原句（場景：{challenge.scene}）
          </span>
          <button
            type="button"
            onClick={() => speakChinese(challenge.plain_sentence, "zh-HK")}
            className="flex min-h-[36px] items-center gap-1 rounded-xl bg-stone-100 px-3 py-1 text-xs font-bold text-zinc-700 hover:bg-stone-200"
          >
            <Volume2 className="h-3.5 w-3.5" />
            粵語朗讀
          </button>
        </div>
        <p className="text-xl font-bold leading-relaxed text-zinc-900 sm:text-2xl">
          {renderHighlightedSentence()}
        </p>
        <p className="mt-2 text-xs font-medium text-zinc-500">
          點選下方最貼切嘅「高分升級卡牌」（可先按「翻轉睇詞義」預習再出牌！）
        </p>
      </div>

      {/* 3 Dynamic 3D Flippable Upgrade Cards */}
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
                whileTap={{ scale: 0.97 }}
                animate={
                  isPicked && !card.is_best
                    ? { x: [0, -8, 8, -6, 6, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.35 }}
                className={`relative min-h-[188px] w-full rounded-3xl border-2 bg-white p-4 shadow-sm transition-colors ${borderStyle}`}
              >
                <div className="flex h-full flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                        {card.low_word} → 升級
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFlippedIds((prev) => ({
                            ...prev,
                            [card.id]: !prev[card.id],
                          }))
                        }
                        className="flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-bold text-zinc-600 hover:bg-stone-200"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {isFlipped ? "睇詞語" : "翻轉詞義"}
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
                          <p className="text-2xl font-black text-emerald-700">
                            {card.high_word}
                          </p>
                          <p className="mt-1 text-xs font-medium text-zinc-400">
                            點擊下方出牌替換禁詞
                          </p>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="back"
                          initial={{ rotateY: 90, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={{ rotateY: -90, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="mt-3 rounded-2xl bg-emerald-50/70 p-3"
                        >
                          <p className="text-sm font-extrabold text-emerald-800">
                            {card.high_word}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-700">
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
                    className={`min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-sm font-extrabold transition-all active:translate-y-0.5 disabled:opacity-75 ${
                      isPicked
                        ? card.is_best
                          ? "bg-emerald-500 text-white"
                          : "bg-red-500 text-white"
                        : "bg-zinc-900 text-white shadow-[0_3px_0_0_#3f3f46] hover:bg-emerald-600 hover:shadow-[0_3px_0_0_#047857]"
                    }`}
                  >
                    {isPicked
                      ? card.is_best
                        ? "文采爆燈！"
                        : "詞意唔太夾"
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
              <div className="flex-1 space-y-2">
                <p
                  className={`text-base font-black ${
                    selectedCard.is_best ? "text-emerald-900" : "text-red-900"
                  }`}
                >
                  {selectedCard.is_best
                    ? `升級成功！獲得 +${selectedCard.bonus_xp + combo * 5} 文采值（含 Combo +${combo * 5}）`
                    : "再試下！睇睇正確高分升級示範："}
                </p>
                <p className="rounded-2xl bg-white/90 p-3.5 text-base font-bold leading-relaxed text-emerald-950">
                  {selectedCard.is_best
                    ? selectedCard.upgraded_sentence
                    : challenge.cards.find((c) => c.is_best)?.upgraded_sentence}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedCard.is_best && (
                    <button
                      type="button"
                      onClick={handleSaveGold}
                      className="min-h-[44px] rounded-2xl border border-emerald-300 bg-white px-4 py-2 text-xs font-extrabold text-emerald-700 hover:bg-emerald-100"
                    >
                      ⭐ 收入我的金句庫
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      speakChinese(
                        challenge.cards.find((c) => c.is_best)?.upgraded_sentence || "",
                        "zh-HK"
                      )
                    }
                    className="flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-4 py-2 text-xs font-extrabold text-zinc-700 hover:bg-stone-100"
                  >
                    <Volume2 className="h-4 w-4" />
                    聽 A 級示範
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="ml-auto flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-[0_3px_0_0_#065f46] active:translate-y-0.5"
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
