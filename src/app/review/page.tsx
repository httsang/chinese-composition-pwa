"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Play,
  ShieldAlert,
  Star,
  TreeDeciduous,
  Volume2,
  XCircle,
} from "lucide-react";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic, type SpeechLang } from "@/lib/speech";
import {
  STORE_UPDATED_EVENT,
  addXpAndTouchStreak,
  loadGoldSentences,
  loadLearnedSkills,
  loadTypoBank,
  recordTypoReviewResult,
} from "@/lib/storage";
import type {
  GoldSentenceItem,
  LearnedSkill,
  SceneCategory,
  TypoBankItem,
} from "@/types/composition";

type ReviewTab = "skills" | "typos" | "gold";
const SCENES: Array<"全部" | SceneCategory> = [
  "全部",
  "校園生活",
  "家庭親情",
  "戶外活動",
  "挫折成長",
];

export default function ReviewPage() {
  const [tab, setTab] = useState<ReviewTab>("skills");
  const [skills, setSkills] = useState<LearnedSkill[]>([]);
  const [typos, setTypos] = useState<TypoBankItem[]>([]);
  const [goldList, setGoldList] = useState<GoldSentenceItem[]>([]);
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);
  const [selectedScene, setSelectedScene] = useState<"全部" | SceneCategory>("全部");
  const [speechLang, setSpeechLang] = useState<SpeechLang>("zh-HK");

  // 1-minute rapid-fire typo quiz state
  const [quizActive, setQuizActive] = useState(false);
  const [quizSeconds, setQuizSeconds] = useState(60);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCombo, setQuizCombo] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<"correct" | "wrong" | null>(null);
  const [swapOrder, setSwapOrder] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setSkills(loadLearnedSkills());
      setTypos(loadTypoBank());
      setGoldList(loadGoldSentences());
    };
    refresh();
    window.addEventListener(STORE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(STORE_UPDATED_EVENT, refresh);
  }, []);

  useEffect(() => {
    if (!quizActive) return;
    const timer = window.setInterval(() => {
      setQuizSeconds((prev) => {
        if (prev <= 1) {
          setQuizActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quizActive]);

  const unmasteredTypos = useMemo(
    () => typos.filter((t) => !t.is_mastered),
    [typos]
  );
  const quizPool = unmasteredTypos.length > 0 ? unmasteredTypos : typos;
  const currentTypo = quizPool.length > 0 ? quizPool[quizIndex % quizPool.length] : null;

  const filteredGold = useMemo(
    () =>
      selectedScene === "全部"
        ? goldList
        : goldList.filter((g) => g.scene === selectedScene),
    [goldList, selectedScene]
  );

  const startQuiz = () => {
    setQuizActive(true);
    setQuizSeconds(60);
    setQuizIndex(0);
    setQuizCombo(0);
    setQuizCorrectCount(0);
    setQuizFeedback(null);
    setSwapOrder(Math.random() > 0.5);
  };

  const handleTypoAnswer = (pickedChar: string) => {
    if (!currentTypo || quizFeedback) return;
    const isRight = pickedChar === currentTypo.correct_char;
    setQuizFeedback(isRight ? "correct" : "wrong");

    const updatedBank = recordTypoReviewResult(currentTypo.id, isRight);
    setTypos(updatedBank);

    if (isRight) {
      setQuizCombo((c) => c + 1);
      setQuizCorrectCount((c) => c + 1);
      addXpAndTouchStreak(15);
      triggerHaptic([15, 25, 15]);
      fireCelebration("small");
    } else {
      setQuizCombo(0);
      triggerHaptic(60);
    }

    window.setTimeout(() => {
      setQuizFeedback(null);
      setQuizIndex((i) => i + 1);
      setSwapOrder(Math.random() > 0.5);
    }, 650);
  };

  const quizOptions = useMemo(() => {
    if (!currentTypo) return [];
    const arr = [currentTypo.correct_char, currentTypo.wrong_char];
    return swapOrder ? arr.reverse() : arr;
  }, [currentTypo, swapOrder]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-zinc-900">
            📚 技巧圖鑑與智能複習（出街溫習神器）
          </h1>
          <p className="text-xs font-semibold text-zinc-500">
            離線亦可使用：隨時查看寫作口訣、1 分鐘錯字通緝快問快答、聽粵語／普通話金句朗讀
          </p>
        </div>

        {/* Cantonese / Mandarin Voice Switch */}
        <div className="flex items-center gap-1 rounded-2xl border border-stone-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setSpeechLang("zh-HK")}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all ${
              speechLang === "zh-HK"
                ? "bg-emerald-500 text-white"
                : "text-zinc-600 hover:bg-stone-100"
            }`}
          >
            🗣️ 粵語朗讀
          </button>
          <button
            type="button"
            onClick={() => setSpeechLang("zh-TW")}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all ${
              speechLang === "zh-TW"
                ? "bg-emerald-500 text-white"
                : "text-zinc-600 hover:bg-stone-100"
            }`}
          >
            🗣️ 普通話朗讀
          </button>
        </div>
      </div>

      {/* 3 Main Sub-Tabs */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          {
            id: "skills" as ReviewTab,
            label: "技巧掌握圖鑑",
            count: `${skills.length} 項`,
            icon: TreeDeciduous,
          },
          {
            id: "typos" as ReviewTab,
            label: "錯字通緝令",
            count: `${unmasteredTypos.length} 待消滅`,
            icon: ShieldAlert,
          },
          {
            id: "gold" as ReviewTab,
            label: "金句好詞庫",
            count: `${goldList.length} 句`,
            icon: BookMarked,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center transition-all active:scale-95 sm:flex-row sm:gap-2 ${
                active
                  ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_3px_0_0_#047857]"
                  : "border-stone-200 bg-white text-zinc-700 hover:border-emerald-300"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div className="leading-tight">
                <div className="text-xs font-black sm:text-sm">{item.label}</div>
                <div
                  className={`text-[10px] font-bold ${
                    active ? "text-emerald-100" : "text-zinc-400"
                  }`}
                >
                  {item.count}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Skill Tree */}
      {tab === "skills" && (
        <section className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {skills.map((skill) => {
            const expanded = expandedSkillId === skill.id;
            return (
              <div
                key={skill.id}
                className="rounded-3xl border-2 border-stone-200 bg-white p-4 shadow-sm transition-all hover:border-emerald-300"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSkillId(expanded ? null : skill.id)
                  }
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                        {skill.category}
                      </span>
                      <span className="text-[11px] font-bold text-zinc-400">
                        已練習 {skill.practice_count} 次
                      </span>
                    </div>
                    <h3 className="text-base font-black text-zinc-900">
                      {skill.skill_name}
                    </h3>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= skill.mastery_level
                              ? "fill-amber-400 text-amber-400"
                              : "text-stone-300"
                          }`}
                        />
                      ))}
                      <span className="ml-1.5 text-xs font-bold text-amber-700">
                        {skill.mastery_level} / 5 星
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 rounded-xl bg-stone-100 p-2 text-zinc-600">
                    {expanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 space-y-2.5 border-t border-stone-200 pt-3.5 text-xs">
                        {skill.formula && (
                          <div className="rounded-2xl bg-amber-50 p-3 font-bold text-amber-950">
                            <span className="font-black text-amber-700">
                              💡 白話口訣：
                            </span>
                            {skill.formula}
                          </div>
                        )}
                        {skill.model_example && (
                          <div className="rounded-2xl bg-stone-50 p-3 font-bold text-zinc-800">
                            <span className="font-black text-zinc-600">
                              ✨ 高分示範：
                            </span>
                            {skill.model_example}
                          </div>
                        )}
                        {skill.best_example_sentence && (
                          <div className="flex items-start justify-between gap-2 rounded-2xl bg-emerald-50 p-3 font-bold text-emerald-950">
                            <div>
                              <span className="font-black text-emerald-700">
                                🏆 我寫過嘅靚句：
                              </span>
                              {skill.best_example_sentence}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                speakChinese(skill.best_example_sentence, speechLang)
                              }
                              className="shrink-0 rounded-xl bg-white p-2 text-emerald-700 shadow-xs"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 2: Typo Wanted List & 1-Min Rapid Quiz */}
      {tab === "typos" && (
        <section className="space-y-5">
          {/* 1-Minute Quick Game Card */}
          <div className="rounded-3xl border-2 border-red-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-black text-red-700">
                  間隔複習 Spaced Repetition
                </span>
                <h2 className="mt-1.5 text-xl font-black text-zinc-900">
                  🚨 錯字通緝令：1 分鐘快問快答
                </h2>
                <p className="text-xs font-semibold text-zinc-500">
                  每個錯別字連續答啱 3 次，即時標記為「👑 已掌握」！
                </p>
              </div>

              {!quizActive ? (
                <button
                  type="button"
                  disabled={quizPool.length === 0}
                  onClick={startQuiz}
                  className="flex min-h-[50px] items-center gap-2 rounded-2xl bg-red-500 px-5 py-3 text-sm font-black text-white shadow-[0_4px_0_0_#b91c1c] active:translate-y-0.5 disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-white" />
                  開始 1 分鐘捉錯字
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="rounded-2xl bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-800">
                    連擊 {quizCombo} · 答對 {quizCorrectCount}
                  </span>
                  <span className="flex items-center gap-1 rounded-2xl bg-red-100 px-3 py-1.5 text-sm font-black text-red-700 tabular-nums">
                    <Clock className="h-4 w-4" />
                    {quizSeconds}s
                  </span>
                </div>
              )}
            </div>

            {quizActive && currentTypo && (
              <motion.div
                key={`${currentTypo.id}-${quizIndex}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-5 rounded-3xl border-2 border-stone-200 bg-[#FAF9F6] p-6 text-center"
              >
                <p className="text-xs font-extrabold text-zinc-500">
                  選出正確的繁體中文字填入空格（連對進度 {currentTypo.correct_streak}/3）
                </p>
                <p className="mt-3 text-3xl font-black tracking-wide text-zinc-900 sm:text-4xl">
                  {currentTypo.context_phrase}
                </p>

                <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-4">
                  {quizOptions.map((char) => (
                    <motion.button
                      key={char}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleTypoAnswer(char)}
                      className="min-h-[84px] rounded-3xl border-2 border-stone-300 bg-white text-4xl font-black text-zinc-900 shadow-[0_5px_0_0_#d6d3d1] transition-all hover:border-emerald-500 hover:bg-emerald-50 active:translate-y-1"
                    >
                      {char}
                    </motion.button>
                  ))}
                </div>

                {quizFeedback && (
                  <div
                    className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-black ${
                      quizFeedback === "correct"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {quizFeedback === "correct" ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        答啱咗！+15 XP
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        正確係「{currentTypo.correct_char}」（連對歸零，下次再戰！）
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {!quizActive && quizSeconds === 0 && (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-center text-sm font-black text-emerald-900">
                🎉 時間到！今輪 1 分鐘共消滅 {quizCorrectCount} 個錯別字！
              </div>
            )}
          </div>

          {/* Typo Bank List */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {typos.map((t) => (
              <div
                key={t.id}
                className={`rounded-3xl border-2 p-4 ${
                  t.is_mastered
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-red-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-lg font-black">
                    <span className="rounded-lg bg-red-100 px-2 py-0.5 text-red-600 line-through">
                      {t.wrong_char}
                    </span>
                    <span className="text-zinc-400">→</span>
                    <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-700">
                      {t.correct_char}
                    </span>
                  </div>
                  {t.is_mastered ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                      <Award className="h-3 w-3" />
                      已掌握
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-800">
                      連對 {t.correct_streak}/3
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm font-bold text-zinc-700">
                  例詞：{t.context_phrase.replace("__", t.correct_char)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Personal Gold Sentences & Vocab Library */}
      {tab === "gold" && (
        <section className="space-y-4">
          {/* Scene Filters */}
          <div className="flex flex-wrap gap-2">
            {SCENES.map((scene) => {
              const active = selectedScene === scene;
              return (
                <button
                  key={scene}
                  type="button"
                  onClick={() => setSelectedScene(scene)}
                  className={`min-h-[42px] rounded-2xl border px-4 py-2 text-xs font-black transition-all ${
                    active
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-stone-200 bg-white text-zinc-700 hover:border-emerald-300"
                  }`}
                >
                  {scene}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredGold.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-800">
                        {item.scene}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-800">
                        {item.technique}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-zinc-400">
                      {item.source}
                    </span>
                  </div>

                  <p className="text-base font-bold leading-relaxed text-zinc-900">
                    「{item.sentence}」
                  </p>

                  {item.vocab_highlights.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.vocab_highlights.map((v) => (
                        <span
                          key={v}
                          className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700"
                        >
                          #{v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
                  <button
                    type="button"
                    onClick={() => speakChinese(item.sentence, "zh-HK")}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-extrabold text-zinc-700 hover:bg-emerald-100 hover:text-emerald-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    粵語朗讀
                  </button>
                  <button
                    type="button"
                    onClick={() => speakChinese(item.sentence, "zh-TW")}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-extrabold text-zinc-700 hover:bg-emerald-100 hover:text-emerald-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    普通話朗讀
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
