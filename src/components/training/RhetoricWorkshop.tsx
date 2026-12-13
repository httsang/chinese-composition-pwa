"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { BookmarkPlus, CheckCircle2, Sparkles, Volume2, Wand2 } from "lucide-react";
import { RHETORIC_TEMPLATES } from "@/lib/seed-data";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic } from "@/lib/speech";
import {
  addGoldSentence,
  addXpAndTouchStreak,
  recordSkillPractice,
} from "@/lib/storage";

export function RhetoricWorkshop({
  onMissionComplete,
}: {
  onMissionComplete?: () => void;
}) {
  const [activeId, setActiveId] = useState(RHETORIC_TEMPLATES[0].id);
  const [values, setValues] = useState<string[]>(["", "", ""]);
  const [savedToast, setSavedToast] = useState(false);

  const template =
    RHETORIC_TEMPLATES.find((t) => t.id === activeId) || RHETORIC_TEMPLATES[0];

  const handleSwitch = (id: string) => {
    setActiveId(id);
    setValues(["", "", ""]);
    setSavedToast(false);
  };

  const assembledSentence = template.template_parts.reduce((acc, part, idx) => {
    const fill = values[idx] ?? "";
    if (idx < template.blanks.length) {
      return acc + part + (fill.trim() || `【${template.blanks[idx].label}】`);
    }
    return acc + part;
  }, "");

  const isComplete = template.blanks.every((_, idx) => Boolean(values[idx]?.trim()));

  const handleSaveSentence = () => {
    if (!isComplete) return;
    addGoldSentence({
      scene: template.scene,
      sentence: assembledSentence,
      technique: template.name,
      vocab_highlights: values.filter(Boolean).slice(0, 3),
      source: "修辭積木",
    });
    recordSkillPractice({
      category: "修辭手法",
      skill_name: `${template.name}句`,
      example_sentence: assembledSentence,
    });
    addXpAndTouchStreak(35, "rhetoric");
    fireCelebration("big");
    triggerHaptic([15, 25, 15]);
    setSavedToast(true);
    onMissionComplete?.();
  };

  const handleAutoFillDemo = () => {
    setValues(template.blanks.map((b) => b.suggestions[0] || ""));
    setSavedToast(false);
  };

  return (
    <div className="space-y-5">
      {/* 6 Required Rhetoric Selector Pills */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {RHETORIC_TEMPLATES.map((t) => {
          const active = t.id === template.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSwitch(t.id)}
              className={`min-h-[48px] rounded-2xl border-2 px-3 py-2 text-sm font-black transition-all active:scale-95 ${
                active
                  ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                  : "border-stone-200 bg-white text-zinc-700 hover:border-emerald-300"
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      {/* Formula Card */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">
            呈分試必考修辭：{template.name}
          </span>
          <button
            type="button"
            onClick={handleAutoFillDemo}
            className="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700 shadow-xs hover:bg-emerald-100"
          >
            <Wand2 className="h-3.5 w-3.5" />
            一鍵填入高分積木示範
          </button>
        </div>
        <p className="mt-2.5 text-sm font-extrabold text-emerald-950">
          口訣公式：{template.formula}
        </p>
        <p className="mt-1 text-xs font-medium text-emerald-800">{template.tip}</p>
      </div>

      {/* Interactive Fill-in-the-blank Building Blocks */}
      <div className="space-y-4 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        {template.blanks.map((blank, idx) => (
          <div key={blank.label} className="space-y-2">
            <label className="flex items-center justify-between text-xs font-extrabold text-zinc-700">
              <span>
                積木 {idx + 1}：{blank.label}
              </span>
              <span className="text-zinc-400">可點選下方詞塊或自由輸入</span>
            </label>
            <input
              type="text"
              value={values[idx] || ""}
              onChange={(e) => {
                const next = [...values];
                next[idx] = e.target.value;
                setValues(next);
                setSavedToast(false);
              }}
              placeholder={blank.placeholder}
              className="min-h-[48px] w-full rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-4 py-2.5 text-base font-bold text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
            <div className="flex flex-wrap gap-2">
              {blank.suggestions.map((sug) => {
                const picked = values[idx] === sug;
                return (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => {
                      const next = [...values];
                      next[idx] = sug;
                      setValues(next);
                      setSavedToast(false);
                      triggerHaptic(10);
                    }}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                      picked
                        ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                        : "border-stone-200 bg-stone-50 text-zinc-700 hover:border-emerald-300"
                    }`}
                  >
                    + {sug}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Live Assembled High-Score Sentence Preview */}
      <motion.div
        layout
        className="rounded-3xl border-2 border-emerald-300 bg-white p-5 shadow-sm"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-black text-emerald-700">
            <Sparkles className="h-4 w-4" />
            實時合成高分靚句（場景：{template.scene}）
          </span>
          <button
            type="button"
            onClick={() => speakChinese(assembledSentence, "zh-HK")}
            className="flex min-h-[36px] items-center gap-1 rounded-xl bg-stone-100 px-3 py-1 text-xs font-bold text-zinc-700 hover:bg-stone-200"
          >
            <Volume2 className="h-3.5 w-3.5" />
            朗讀靚句
          </button>
        </div>

        <p className="text-lg font-bold leading-relaxed text-zinc-900 sm:text-xl">
          {template.template_parts.map((part, idx) => (
            <React.Fragment key={idx}>
              <span>{part}</span>
              {idx < template.blanks.length && (
                <span
                  className={`mx-0.5 rounded-lg px-2 py-0.5 font-black ${
                    values[idx]?.trim()
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {values[idx]?.trim() || `（${template.blanks[idx].label}）`}
                </span>
              )}
            </React.Fragment>
          ))}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-zinc-500">
            參考滿分示範：{template.model_sentence}
          </p>
          <button
            type="button"
            disabled={!isComplete}
            onClick={handleSaveSentence}
            className="flex min-h-[50px] items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-black text-white shadow-[0_4px_0_0_#047857] transition-all active:translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
          >
            {savedToast ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                已存入「我的金句庫」(+35 XP)
              </>
            ) : (
              <>
                <BookmarkPlus className="h-5 w-5" />
                合成並存入「我的金句庫」
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
