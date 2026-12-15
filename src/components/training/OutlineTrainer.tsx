"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { OUTLINE_PROMPTS } from "@/lib/seed-data";
import { fireCelebration } from "@/lib/confetti";
import { triggerHaptic } from "@/lib/speech";
import {
  addXpAndTouchStreak,
  recordSkillPractice,
  saveOutlineDraft,
} from "@/lib/storage";

const TOTAL_SECONDS = 300; // 5 分鐘

export function OutlineTrainer({
  onMissionComplete,
}: {
  onMissionComplete?: () => void;
}) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [running, setRunning] = useState(false);
  const [showHints, setShowHints] = useState(true);
  const [head, setHead] = useState("");
  const [body1, setBody1] = useState("");
  const [body2, setBody2] = useState("");
  const [tail, setTail] = useState("");
  const [completed, setCompleted] = useState(false);

  const prompt = OUTLINE_PROMPTS[promptIndex];

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isUrgent = secondsLeft <= 60 && running;

  const isAllFilled =
    head.trim().length >= 4 &&
    body1.trim().length >= 4 &&
    body2.trim().length >= 4 &&
    tail.trim().length >= 4;

  const handleNextPrompt = () => {
    setPromptIndex((prev) => (prev + 1) % OUTLINE_PROMPTS.length);
    setSecondsLeft(TOTAL_SECONDS);
    setRunning(false);
    setHead("");
    setBody1("");
    setBody2("");
    setTail("");
    setCompleted(false);
  };

  const handleSubmitOutline = () => {
    if (!isAllFilled) return;
    setRunning(false);
    saveOutlineDraft({
      prompt_id: prompt.id,
      title: prompt.title,
      genre: prompt.genre,
      head: head.trim(),
      body1: body1.trim(),
      body2: body2.trim(),
      tail: tail.trim(),
      seconds_used: TOTAL_SECONDS - secondsLeft,
    });
    recordSkillPractice({
      category: "結構佈局",
      skill_name: "鳳頭、豬肚、豹尾四段法",
      example_sentence: `《${prompt.title}》豹尾：${tail.trim()}`,
    });
    addXpAndTouchStreak(45, "outline");
    fireCelebration("big");
    triggerHaptic([20, 30, 20]);
    setCompleted(true);
    onMissionComplete?.();
  };

  const fields = [
    {
      step: "① 鳳頭（精短破題）",
      color: "border-blue-300 bg-blue-50/50",
      badge: "bg-blue-600",
      value: head,
      setter: setHead,
      hint: prompt.hints.head,
      placeholder: "寫出吸引閱卷老師嘅開頭點子（如設問、倒敘、畫面引入）…",
    },
    {
      step: "② 豬肚一（起因背景）",
      color: "border-sky-300 bg-sky-50/50",
      badge: "bg-sky-600",
      value: body1,
      setter: setBody1,
      hint: prompt.hints.body1,
      placeholder: "簡明交代時間、地點、人物與事情起因…",
    },
    {
      step: "③ 豬肚二（波折／五感細節）",
      color: "border-indigo-300 bg-indigo-50/50",
      badge: "bg-indigo-600",
      value: body2,
      setter: setBody2,
      hint: prompt.hints.body2,
      placeholder: "全文最關鍵！寫出困難波折＋至少兩種五感細節（視聽嗅味觸）…",
    },
    {
      step: "④ 豹尾（道理／感情昇華）",
      color: "border-blue-400 bg-blue-100/40",
      badge: "bg-blue-700",
      value: tail,
      setter: setTail,
      hint: prompt.hints.tail,
      placeholder: "扣題收尾！避免有景無情，點出道理或真摯情感昇華…",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Prompt + 5-min Countdown Header — BLUE THEME */}
      <div className="rounded-3xl border-2 border-blue-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-black text-white">
              {prompt.genre}
            </span>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
              {prompt.scene}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-base font-black tabular-nums ${
                isUrgent
                  ? "animate-pulse bg-red-100 text-red-600"
                  : "bg-blue-50 text-blue-900"
              }`}
            >
              <Clock className="h-4 w-4 text-blue-600" />
              <span>
                {mins}:{secs}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="flex min-h-[44px] items-center gap-1 rounded-2xl bg-blue-500 px-4 py-2 text-xs font-black text-white shadow-[0_3px_0_0_#1d4ed8] transition-all hover:bg-blue-600 active:translate-y-0.5"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? "暫停計時" : "開始 5 分鐘"}
            </button>
            <button
              type="button"
              onClick={handleNextPrompt}
              className="flex min-h-[44px] items-center gap-1 rounded-2xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-extrabold text-blue-800 hover:bg-blue-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              換一條真題
            </button>
          </div>
        </div>

        <h3 className="mt-4 text-2xl font-black text-zinc-900">
          《{prompt.title}》
        </h3>
        <p className="mt-1.5 text-sm font-medium leading-relaxed text-zinc-600">
          {prompt.requirement}
        </p>

        {/* Bonus Vocab Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-extrabold text-blue-700">
            推薦備用高分詞：
          </span>
          {prompt.bonus_words.map((w) => (
            <span
              key={w}
              className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800"
            >
              {w}
            </span>
          ))}
          <button
            type="button"
            onClick={() => setShowHints((s) => !s)}
            className="ml-auto flex items-center gap-1 rounded-xl bg-sky-100 px-3 py-1 text-xs font-bold text-sky-900 hover:bg-sky-200"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            {showHints ? "隱藏老師提示" : "顯示老師提示"}
          </button>
        </div>
      </div>

      {/* Mandatory 4-Box Structure — BLUE HARMONIZED THEME */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <div
            key={f.step}
            className={`rounded-3xl border-2 p-4 transition-all ${f.color}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className={`rounded-xl px-3 py-1 text-xs font-black text-white ${f.badge}`}
              >
                {f.step}
              </span>
              <span className="text-[11px] font-bold text-blue-700">
                {f.value.trim().length >= 4 ? "✅ 已填寫" : "至少 4 字"}
              </span>
            </div>
            {showHints && (
              <p className="mb-2.5 rounded-xl bg-white/85 px-3 py-2 text-xs font-medium leading-relaxed text-zinc-600">
                💡 {f.hint}
              </p>
            )}
            <textarea
              rows={3}
              value={f.value}
              onFocus={() => {
                if (!running && secondsLeft === TOTAL_SECONDS) setRunning(true);
              }}
              onChange={(e) => {
                f.setter(e.target.value);
                setCompleted(false);
              }}
              placeholder={f.placeholder}
              className="w-full resize-none rounded-2xl border border-blue-200 bg-white p-3 text-sm font-bold text-zinc-900 outline-none focus:border-blue-500"
            />
          </div>
        ))}
      </div>

      {/* Submit Bar — BLUE THEME */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-blue-200 bg-white p-4 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setSecondsLeft(TOTAL_SECONDS);
            setRunning(false);
          }}
          className="flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
        >
          <RotateCcw className="h-4 w-4" />
          重設 5 分鐘
        </button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={!isAllFilled}
          onClick={handleSubmitOutline}
          className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-blue-500 px-6 py-3 text-sm font-black text-white shadow-[0_4px_0_0_#1d4ed8] transition-all hover:bg-blue-600 active:translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
        >
          {completed ? (
            <>
              <CheckCircle2 className="h-5 w-5" />
              大綱審題過關！(+45 XP)
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              完成四格大綱（防離題驗證）
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}
