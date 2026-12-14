"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  Sparkles,
  Volume2,
  Wand2,
} from "lucide-react";
import { RHETORIC_TEMPLATES } from "@/lib/rhetoric-bank";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic } from "@/lib/speech";
import {
  addGoldSentence,
  addXpAndTouchStreak,
  appendAiRhetoricTemplates,
  loadAiRhetoricTemplates,
  recordSkillPractice,
} from "@/lib/storage";
import type { RhetoricTemplate } from "@/types/composition";

const RHETORIC_NAMES: RhetoricTemplate["name"][] = [
  "明喻",
  "擬人",
  "排比",
  "反問",
  "設問",
  "疊字",
];

export function RhetoricWorkshop({
  onMissionComplete,
}: {
  onMissionComplete?: () => void;
}) {
  const [selectedName, setSelectedName] =
    useState<RhetoricTemplate["name"]>("明喻");
  const [aiTemplates, setAiTemplates] = useState<RhetoricTemplate[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [values, setValues] = useState<string[]>(["", "", ""]);
  const [savedToast, setSavedToast] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<string | null>(null);

  useEffect(() => {
    setAiTemplates(loadAiRhetoricTemplates());
  }, []);

  const templatesForType = useMemo(() => {
    const merged = [...aiTemplates, ...RHETORIC_TEMPLATES];
    return merged.filter((t) => t.name === selectedName);
  }, [aiTemplates, selectedName]);

  const countByName = useMemo(() => {
    const merged = [...aiTemplates, ...RHETORIC_TEMPLATES];
    return RHETORIC_NAMES.reduce(
      (acc, name) => {
        acc[name] = merged.filter((t) => t.name === name).length;
        return acc;
      },
      {} as Record<RhetoricTemplate["name"], number>
    );
  }, [aiTemplates]);

  const safeIdx =
    templatesForType.length > 0 ? questionIdx % templatesForType.length : 0;
  const template = templatesForType[safeIdx] || RHETORIC_TEMPLATES[0];

  const handleSwitchType = (name: RhetoricTemplate["name"]) => {
    setSelectedName(name);
    setQuestionIdx(0);
    setValues(["", "", ""]);
    setSavedToast(false);
    setGenMessage(null);
  };

  const handleSelectQuestion = (idx: number) => {
    setQuestionIdx(idx);
    setValues(["", "", ""]);
    setSavedToast(false);
  };

  const handleNextQuestion = () => {
    const nextIdx = (safeIdx + 1) % Math.max(1, templatesForType.length);
    handleSelectQuestion(nextIdx);
  };

  const assembledSentence = template.template_parts.reduce((acc, part, idx) => {
    const fill = values[idx] ?? "";
    if (idx < template.blanks.length) {
      return acc + part + (fill.trim() || `【${template.blanks[idx].label}】`);
    }
    return acc + part;
  }, "");

  const isComplete = template.blanks.every((_, idx) =>
    Boolean(values[idx]?.trim())
  );

  const handleSaveSentence = () => {
    if (!isComplete) return;
    addGoldSentence({
      scene: template.scene,
      sentence: assembledSentence,
      technique: `${template.name}（${template.topic_tag}）`,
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

  const handleGenerateNewTemplates = async () => {
    setGenerating(true);
    setGenMessage(null);
    try {
      const res = await fetch("/api/generate-drills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "rhetoric",
          rhetoricName: selectedName,
          existingPrompts: templatesForType.map((t) => t.topic_tag),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "生成修辭新題失敗");
      }
      const created = (data.templates || []) as RhetoricTemplate[];
      if (created.length === 0) {
        throw new Error("未收到有效新修辭題，請再試一次。");
      }
      const updated = appendAiRhetoricTemplates(created);
      setAiTemplates(updated);
      setQuestionIdx(0);
      setValues(["", "", ""]);
      setSavedToast(false);
      setGenMessage(
        `✨ 已為「${selectedName}」新增 ${created.length} 條全新修辭題目！`
      );
      fireCelebration("small");
    } catch (err) {
      setGenMessage(
        err instanceof Error ? err.message : "暫時未能生成修辭新題，請稍後再試。"
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 6 Required Rhetoric Selector Pills (showing question count per type) */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {RHETORIC_NAMES.map((name) => {
          const active = name === selectedName;
          return (
            <button
              key={name}
              type="button"
              onClick={() => handleSwitchType(name)}
              className={`flex min-h-[52px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1.5 transition-all active:scale-95 ${
                active
                  ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                  : "border-stone-200 bg-white text-zinc-700 hover:border-emerald-300"
              }`}
            >
              <span className="text-sm font-black">{name}</span>
              <span
                className={`text-[10px] font-bold ${
                  active ? "text-emerald-100" : "text-zinc-400"
                }`}
              >
                {countByName[name]} 題
              </span>
            </button>
          );
        })}
      </div>

      {/* Multi-Question Topic Bar + AI New Questions */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">
              {template.name} · 第 {safeIdx + 1}/{templatesForType.length} 題
            </span>
            {templatesForType.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectQuestion(idx)}
                className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition-all ${
                  idx === safeIdx
                    ? "bg-zinc-900 text-white"
                    : "bg-white text-emerald-900 hover:bg-emerald-100"
                }`}
              >
                {idx + 1}. {t.topic_tag}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoFillDemo}
              className="flex min-h-[36px] items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-700 shadow-xs hover:bg-emerald-100"
            >
              <Wand2 className="h-3.5 w-3.5" />
              一鍵填入示範
            </button>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="flex min-h-[36px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
            >
              換下一題
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateNewTemplates()}
              className="flex min-h-[36px] items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-zinc-800 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              AI 出新題
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-sm font-extrabold text-emerald-950">
          口訣公式：{template.formula}
        </p>
        <p className="mt-0.5 text-xs font-medium text-emerald-800">
          {template.tip}
        </p>

        {genMessage && (
          <p className="mt-2 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-bold text-emerald-900">
            {genMessage}
          </p>
        )}
      </div>

      {/* LIVE ASSEMBLED HIGH-SCORE SENTENCE PREVIEW — PLACED ABOVE THE 3 BUILDING BLOCKS! */}
      <motion.div
        layout
        className="rounded-3xl border-2 border-emerald-400 bg-white p-5 shadow-sm"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-black text-emerald-700">
            <Sparkles className="h-4 w-4" />
            實時合成高分靚句（主題：{template.topic_tag} · 場景：{template.scene}）
          </span>
          <button
            type="button"
            onClick={() => speakChinese(assembledSentence, "zh-HK")}
            className="flex min-h-[36px] items-center gap-1 rounded-xl bg-stone-100 px-3 py-1 text-xs font-bold text-zinc-700 hover:bg-stone-200"
          >
            <Volume2 className="h-3.5 w-3.5" />
            粵語朗讀靚句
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3.5">
          <p className="text-xs font-medium text-zinc-500">
            參考滿分示範：{template.model_sentence}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!isComplete}
              onClick={handleSaveSentence}
              className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-black text-white shadow-[0_4px_0_0_#047857] transition-all active:translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
            >
              {savedToast ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  已存入金句庫 (+35 XP)
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-5 w-5" />
                  合成並存入「我的金句庫」
                </>
              )}
            </button>

            {savedToast && (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-zinc-900 px-4 py-2.5 text-sm font-black text-white shadow-[0_4px_0_0_#3f3f46] active:translate-y-0.5"
              >
                挑戰下一題
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* INTERACTIVE BUILDING BLOCKS 1–3: DESKTOP 1 ROW × 3 COLUMNS (lg:grid-cols-3) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {template.blanks.map((blank, idx) => (
          <div
            key={`${template.id}-${blank.label}-${idx}`}
            className="flex flex-col justify-between space-y-3 rounded-3xl border-2 border-stone-200 bg-white p-4 shadow-sm"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-xl bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                  積木 {idx + 1}：{blank.label}
                </span>
                {values[idx]?.trim() && (
                  <span className="text-[11px] font-bold text-emerald-600">
                    ✓ 已填
                  </span>
                )}
              </div>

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
                className="min-h-[46px] w-full rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-zinc-400">
                點選高分詞塊（可即時見到上方靚句變化）：
              </p>
              <div className="flex flex-wrap gap-1.5">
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
                      className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-left text-xs font-bold transition-all active:scale-95 ${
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
          </div>
        ))}
      </div>
    </div>
  );
}
