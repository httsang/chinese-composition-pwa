"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import {
  compressImageFile,
  exportEssayReportImage,
  exportEssayReportPdf,
} from "@/lib/report-export";
import { fireCelebration } from "@/lib/confetti";
import { speakChinese, triggerHaptic } from "@/lib/speech";
import {
  addGoldSentence,
  addTyposToBank,
  addXpAndTouchStreak,
  buildClientExportPayload,
  downloadJsonFile,
  loadEssayRecords,
  loadUserProgress,
  saveEssayRecord,
} from "@/lib/storage";
import type { EssayRecord } from "@/types/composition";

const SAMPLE_ESSAY_TITLE = "校園風景";
const SAMPLE_ESSAY_TEXT =
  "每天上學時，我都會經過操場。操場旁邊有一棵很大的樹，也有很多監色的長凳。小息時，大家跑到操場，我看見同學們玩得很開心，也可以聽到大家的笑聲。今天我跌到了，好在同學扶起我，我覺得好感動，校園真的很美。";

export default function GradeEssayPage() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [grading, setGrading] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EssayRecord | null>(null);
  const [recentEssays, setRecentEssays] = useState<EssayRecord[]>([]);
  const [studentName, setStudentName] = useState("子柔");
  const [savedUpgradeIdx, setSavedUpgradeIdx] = useState<Record<number, boolean>>({});

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const history = loadEssayRecords();
    setRecentEssays(history);
    if (history.length > 0) {
      setResult(history[0]);
    }
    setStudentName(loadUserProgress().student_name || "子柔");
  }, []);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const files = Array.from(fileList).slice(0, 6 - images.length);
    try {
      const compressed = await Promise.all(
        files.map((f) => compressImageFile(f, 1400, 0.82))
      );
      setImages((prev) => [...prev, ...compressed].slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "圖片處理失敗");
    }
  };

  const handleGrade = async (forceDemo = false) => {
    if (!text.trim() && images.length === 0) {
      setError("請先影相上傳手寫作文原稿紙，或者直接輸入作文文字。");
      return;
    }

    setError(null);
    setGrading(true);
    setSavedUpgradeIdx({});

    try {
      const res = await fetch("/api/grade-essay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          text: text.trim(),
          images,
          forceDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "批改失敗");
      }

      const record = data.record as EssayRecord;
      setResult(record);
      const updatedHistory = saveEssayRecord(record);
      setRecentEssays(updatedHistory);

      if (record.typos && record.typos.length > 0) {
        addTyposToBank(record.typos);
      }

      addXpAndTouchStreak(60);
      fireCelebration("big");
      triggerHaptic([20, 30, 20]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "批改時發生錯誤");
    } finally {
      setGrading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setExporting("pdf");
    try {
      await exportEssayReportPdf(result, studentName);
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    if (!result) return;
    setExporting("png");
    try {
      await exportEssayReportImage(result, studentName);
    } finally {
      setExporting(null);
    }
  };

  const handleExportSingleJson = () => {
    if (!result) return;
    const payload = buildClientExportPayload(result.id);
    const safeTitle = result.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 20);
    downloadJsonFile(payload, `chinese_essay_${safeTitle}.json`);
  };

  const scoreBars = result
    ? [
        {
          label: "內容立意",
          value: result.score_breakdown.content,
          max: 40,
          color: "bg-emerald-500",
        },
        {
          label: "表達與文采",
          value: result.score_breakdown.expression,
          max: 30,
          color: "bg-sky-500",
        },
        {
          label: "結構佈局",
          value: result.score_breakdown.structure,
          max: 20,
          color: "bg-amber-500",
        },
        {
          label: "字體、錯別字與標點",
          value: result.score_breakdown.punctuation,
          max: 10,
          color: "bg-purple-500",
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-zinc-900">
            📸 手寫作文拍照批改（呈分試老師）
          </h1>
          <p className="text-xs font-semibold text-zinc-500">
            支援 iPad 雙欄分屏、多頁原稿紙拍照 OCR、自動抓取錯別字入庫、B→A 段落升級及 PDF 報告下載
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTitle(SAMPLE_ESSAY_TITLE);
            setText(SAMPLE_ESSAY_TEXT);
            setError(null);
          }}
          className="min-h-[44px] rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
        >
          ✨ 載入示範作文即時試批
        </button>
      </div>

      {/* iPad Dual-Column Split View (lg: 12 cols = 5 left input + 7 right grading report) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Handwritten Upload / Text Input */}
        <section className="space-y-4 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:col-span-5">
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-zinc-700">
              作文題目（選填，留空由 AI 自動讀取原稿紙題目）
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：校園風景 / 一次難忘的失敗"
              className="min-h-[48px] w-full rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-4 py-2.5 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {/* Camera & Multi-page Gallery Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-emerald-500 bg-emerald-50 px-3 py-3 text-xs font-black text-emerald-800 transition-all hover:bg-emerald-100 active:scale-95"
            >
              <Camera className="h-5 w-5 text-emerald-600" />
              <span>影相拍原稿紙</span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-3 py-3 text-xs font-black text-zinc-800 transition-all hover:border-emerald-400 active:scale-95"
            >
              <Upload className="h-5 w-5 text-zinc-600" />
              <span>多頁相簿上傳 ({images.length}/6)</span>
            </button>
          </div>

          {/* Uploaded Handwritten Thumbnails */}
          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {images.map((src, idx) => (
                <div
                  key={idx}
                  className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`手寫原稿第 ${idx + 1} 頁`}
                    className="h-28 w-full object-cover"
                  />
                  <span className="absolute bottom-1 left-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    第 {idx + 1} 頁
                  </span>
                  <button
                    type="button"
                    aria-label="刪除相片"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow-sm"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Direct Text Input */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-extrabold text-zinc-700">
                或直接輸入／貼上作文文字
              </label>
              <span className="text-[11px] font-bold text-zinc-400">
                {text.trim().length} 字
              </span>
            </div>
            <textarea
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="貼上作文內容，或者直接用上方按鈕拍攝手寫作文原稿紙（支援多頁）…"
              className="w-full rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] p-3.5 text-sm font-medium leading-relaxed text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {error && (
            <div className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
              <p>{error}</p>
              <button
                type="button"
                disabled={grading}
                onClick={() => void handleGrade(true)}
                className="min-h-[38px] rounded-xl bg-white px-3 py-1.5 text-xs font-black text-emerald-800 shadow-xs ring-1 ring-emerald-300 hover:bg-emerald-50"
              >
                🧪 先用本地示範批改預覽報告與 PDF
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={grading}
            onClick={() => void handleGrade(false)}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-base font-black text-white shadow-[0_4px_0_0_#047857] transition-all hover:bg-emerald-600 active:translate-y-0.5 disabled:opacity-60"
          >
            {grading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                AI 呈分試老師紅筆批改中…
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                開始 AI 呈分試紅筆批改 (+60 XP)
              </>
            )}
          </button>

          {/* Recent Graded Essays Quick Switcher */}
          {recentEssays.length > 0 && (
            <div className="border-t border-stone-200 pt-3">
              <p className="mb-2 text-xs font-extrabold text-zinc-500">
                最近批改記錄（點擊切換報告）
              </p>
              <div className="flex flex-wrap gap-1.5">
                {recentEssays.slice(0, 5).map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setResult(e)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      result?.id === e.id
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-stone-200 bg-stone-50 text-zinc-600 hover:border-emerald-300"
                    }`}
                  >
                    《{e.title}》 {e.total_score}分
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Real-Time AI Grading Report */}
        <section className="space-y-5 lg:col-span-7">
          {!result ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-stone-300 bg-white/70 p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
                <FileText className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-lg font-black text-zinc-800">
                右側將實時顯示 AI 逐句紅筆批改報告
              </h2>
              <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-zinc-500">
                在左側拍下小朋友的手寫原稿紙（支援多頁）或點上方「載入示範作文即時試批」，系統會自動評分、抓出錯別字並生成 B 級 → A 級段落升級示範，更可一鍵下載 A4 PDF 報告！
              </p>
            </div>
          ) : (
            <motion.div
              key={result.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Demo Notice if no API key */}
              {result.is_demo && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
                  💡 目前以本地示範引擎批改。填入 <code>.env.local</code> 的{" "}
                  <code>GEMINI_API_KEY</code> 後，即可啟用 Gemini 多模態視覺手寫 OCR 真人級逐字批改！
                </div>
              )}

              {/* Score Header & Export Toolbar */}
              <div className="rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
                      呈分試評核報告
                    </span>
                    <h2 className="mt-2 text-2xl font-black text-zinc-900">
                      《{result.title}》
                    </h2>
                    <p className="text-xs font-medium text-zinc-500">
                      批改時間：{new Date(result.created_at).toLocaleString("zh-HK")}
                    </p>
                  </div>

                  <div className="flex flex-col items-center rounded-3xl border-2 border-emerald-400 bg-emerald-50 px-6 py-3">
                    <span className="text-[11px] font-extrabold text-emerald-700">
                      呈分試總分
                    </span>
                    <span className="text-4xl font-black text-emerald-700 tabular-nums">
                      {result.total_score}
                      <span className="text-base font-bold text-emerald-600">
                        /100
                      </span>
                    </span>
                  </div>
                </div>

                {/* 4-Dimension Score Progress Bars */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {scoreBars.map((b) => {
                    const pct = Math.min(100, Math.round((b.value / b.max) * 100));
                    return (
                      <div
                        key={b.label}
                        className="rounded-2xl bg-[#FAF9F6] p-3"
                      >
                        <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-zinc-700">
                          <span>{b.label}</span>
                          <span className="tabular-nums">
                            {b.value} / {b.max}
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-stone-200">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.45 }}
                            className={`h-full rounded-full ${b.color}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {result.teacher_comment && (
                  <p className="mt-4 rounded-2xl bg-emerald-50/70 p-3.5 text-sm font-bold leading-relaxed text-emerald-950">
                    👩‍🏫 老師總評：{result.teacher_comment}
                  </p>
                )}

                {/* One-Click Download Action Row */}
                <div className="mt-4 flex flex-wrap gap-2.5 border-t border-stone-200 pt-4">
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={handleDownloadPdf}
                    className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-4 py-2.5 text-xs font-black text-white shadow-[0_3px_0_0_#3f3f46] active:translate-y-0.5 disabled:opacity-60"
                  >
                    {exporting === "pdf" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    下載完整報告 (A4 PDF)
                  </button>

                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={handleDownloadPng}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-2 border-stone-200 bg-white px-4 py-2.5 text-xs font-black text-zinc-800 hover:border-emerald-400 active:scale-95"
                  >
                    {exporting === "png" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                    下載圖片 (PNG)
                  </button>

                  <button
                    type="button"
                    onClick={handleExportSingleJson}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-black text-emerald-800 hover:bg-emerald-100 active:scale-95"
                  >
                    <FileJson className="h-4 w-4" />
                    單篇 JSON
                  </button>
                </div>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/60 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-black text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    寫作亮點
                  </h3>
                  <ul className="space-y-1.5 text-xs font-bold leading-relaxed text-emerald-950">
                    {result.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-3xl border-2 border-amber-200 bg-amber-50/70 p-4">
                  <h3 className="mb-2 flex items-center gap-1.5 text-sm font-black text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    重點改進建議
                  </h3>
                  <ul className="space-y-1.5 text-xs font-bold leading-relaxed text-amber-950">
                    {result.improvements.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Red-Pen Typo Wanted List */}
              {result.typos && result.typos.length > 0 && (
                <div className="rounded-3xl border-2 border-red-200 bg-red-50/70 p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-black text-red-800">
                      🚨 錯別字紅筆通緝（已自動加入「錯字通緝令」複習庫）
                    </h3>
                    <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                      {result.typos.length} 個錯字
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {result.typos.map((t, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-red-200 bg-white p-3"
                      >
                        <div className="flex items-center gap-2 text-base font-black">
                          <span className="rounded-lg bg-red-100 px-2 py-0.5 text-red-600 line-through">
                            {t.wrong_char}
                          </span>
                          <span className="text-zinc-400">→</span>
                          <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-700">
                            {t.correct_char}
                          </span>
                          <span className="text-xs font-bold text-zinc-600">
                            （{t.context_phrase}）
                          </span>
                        </div>
                        {t.explanation && (
                          <p className="mt-1.5 text-xs font-medium text-zinc-600">
                            {t.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* High-Contrast B -> A Upgrade Comparison */}
              {result.sentence_upgrades && result.sentence_upgrades.length > 0 && (
                <div className="space-y-3 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
                  <h3 className="text-base font-black text-zinc-900">
                    ✨ 高對比「B 級 → A 級段落升級對照」
                  </h3>
                  {result.sentence_upgrades.map((u, i) => (
                    <div
                      key={i}
                      className="space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
                          升級手法：{u.technique}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese(u.upgraded, "zh-HK")}
                            className="flex min-h-[36px] items-center gap-1 rounded-xl bg-white px-3 py-1 text-xs font-bold text-zinc-700 shadow-xs"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            朗讀 A 級
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addGoldSentence({
                                scene: "校園生活",
                                sentence: u.upgraded,
                                technique: u.technique,
                                vocab_highlights: [],
                                source: "AI升級",
                              });
                              setSavedUpgradeIdx((prev) => ({
                                ...prev,
                                [i]: true,
                              }));
                            }}
                            className="flex min-h-[36px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            {savedUpgradeIdx[i] ? "已收入金句庫" : "收入金句庫"}
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-bold leading-relaxed text-amber-950">
                        <span className="mr-1.5 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                          B 級原句
                        </span>
                        {u.original}
                      </div>

                      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm font-bold leading-relaxed text-emerald-950">
                        <span className="mr-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                          A 級示範
                        </span>
                        {u.upgraded}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* OCR Transcribed Full Text */}
              {result.transcribed_text && (
                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-2 text-sm font-black text-zinc-800">
                    📝 OCR 繁體文字轉錄
                  </h3>
                  <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-zinc-700">
                    {result.transcribed_text}
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </section>
      </div>
    </div>
  );
}
