"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { exportEssayReportPdf } from "@/lib/report-export";
import { formatSourceLabel } from "@/lib/xp-rules";
import {
  buildClientExportPayload,
  downloadJsonFile,
  getTodayStr,
  hydrateFromSupabase,
  loadEssayRecords,
  loadLocalCachedMaterials,
  loadUserProgress,
  saveLocalCachedMaterials,
  saveUserProgress,
} from "@/lib/storage";
import type {
  EssayRecord,
  MaterialCategory,
  UserProgress,
  WebMaterialCacheItem,
} from "@/types/composition";

const CATEGORIES: MaterialCategory[] = [
  "呈分試真題",
  "好詞好句",
  "範文結構",
  "實用文格式",
];

const QUICK_TOPICS: Array<{ category: MaterialCategory; label: string; query: string }> = [
  {
    category: "呈分試真題",
    label: "記敘文：難忘的經歷",
    query: "香港小五小六呈分試 記敘文 難忘的經歷",
  },
  {
    category: "好詞好句",
    label: "情緒與心理描寫詞句",
    query: "香港小學生 高分中文作文 心理描寫 四字詞",
  },
  {
    category: "實用文格式",
    label: "書信與建議書格式",
    query: "香港小學呈分試 實用文 書信 建議書 格式",
  },
  {
    category: "範文結構",
    label: "描寫文步移法結構",
    query: "香港高小 描寫文 步移法 借景抒情",
  },
];

export default function ArchiveAndCachePage() {
  const [category, setCategory] = useState<MaterialCategory>("呈分試真題");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [lastResultMeta, setLastResultMeta] = useState<{
    fromLibrary: boolean;
    title: string;
  } | null>(null);

  const [materials, setMaterials] = useState<WebMaterialCacheItem[]>([]);
  const [filterCat, setFilterCat] = useState<"全部" | MaterialCategory>("全部");
  const [expandedMaterialId, setExpandedMaterialId] = useState<string | null>(null);
  const [essays, setEssays] = useState<EssayRecord[]>([]);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [studentInput, setStudentInput] = useState("子柔");
  const [savedNameBadge, setSavedNameBadge] = useState(false);
  const [parentPanelOpen, setParentPanelOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    cloudSynced: boolean;
    aiReady: boolean;
  }>({ cloudSynced: false, aiReady: false });
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const p = loadUserProgress();
    setProgress(p);
    setStudentInput(p.student_name || "子柔");
    setEssays(loadEssayRecords());
    const localMats = loadLocalCachedMaterials();
    setMaterials(localMats);
    if (localMats.length > 0) {
      setExpandedMaterialId(localMats[0].id);
    }

    void (async () => {
      try {
        const [matRes, syncRes] = await Promise.all([
          fetch("/api/fetch-materials"),
          fetch("/api/sync"),
        ]);
        if (matRes.ok) {
          const matJson = await matRes.json();
          if (Array.isArray(matJson.materials) && matJson.materials.length > 0) {
            setMaterials(matJson.materials);
            saveLocalCachedMaterials(matJson.materials);
          }
        }
        if (syncRes.ok) {
          const syncJson = await syncRes.json();
          setSyncStatus({
            cloudSynced: Boolean(syncJson.supabaseConnected),
            aiReady: Boolean(syncJson.geminiConfigured),
          });
        }
      } catch {
        // Offline: keep local cached materials
      }
    })();
  }, []);

  const handleFetchMaterial = async (
    targetCategory = category,
    targetQuery = query
  ) => {
    const q = targetQuery.trim();
    if (!q) return;

    setSearching(true);
    setSearchError(null);

    try {
      const res = await fetch("/api/fetch-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: targetCategory, query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "搜尋失敗");
      }

      const item = data.material as WebMaterialCacheItem;
      setLastResultMeta({
        fromLibrary: Boolean(data.cacheHit),
        title: item.structured_content.title,
      });

      const nextMaterials = [
        item,
        ...materials.filter((m) => m.topic_hash !== item.topic_hash),
      ];
      setMaterials(nextMaterials);
      saveLocalCachedMaterials(nextMaterials);
      setExpandedMaterialId(item.id);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "暫時未能連線搜尋，請先瀏覽已收錄筆記。"
      );
    } finally {
      setSearching(false);
    }
  };

  const handleExportAllJson = () => {
    const payload = buildClientExportPayload();
    downloadJsonFile(payload, `chinese_essay_records_${getTodayStr()}.json`);
  };

  const handleExportSingleEssayJson = (essay: EssayRecord) => {
    const payload = buildClientExportPayload(essay.id);
    const safeTitle = essay.title.replace(/[\\/:*?"<>|]/g, "_").slice(0, 20);
    downloadJsonFile(payload, `chinese_essay_${safeTitle}_${getTodayStr()}.json`);
  };

  const handleSaveStudentName = () => {
    if (!progress || !studentInput.trim()) return;
    const updated = saveUserProgress({
      ...progress,
      student_name: studentInput.trim(),
    });
    setProgress(updated);
    setSavedNameBadge(true);
    window.setTimeout(() => setSavedNameBadge(false), 2000);
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await hydrateFromSupabase();
      if (res.synced) {
        setProgress(loadUserProgress());
        setEssays(loadEssayRecords());
        setMaterials(loadLocalCachedMaterials());
      }
    } finally {
      setSyncing(false);
    }
  };

  const visibleMaterials =
    filterCat === "全部"
      ? materials
      : materials.filter((m) => m.category === filterCat);

  return (
    <div className="space-y-6">
      {/* Clean Child-Friendly Header (zero backend/API jargon!) */}
      <div>
        <h1 className="text-2xl font-black text-zinc-900">
          🗂️ 呈分試素材庫 & 作文檔案
        </h1>
        <p className="mt-0.5 text-xs font-semibold text-zinc-600">
          搜尋並收藏香港高小呈分試真題、好詞好句與實用文格式，亦可以隨時重溫過往批改過嘅作文。
        </p>
      </div>

      {/* Kid-Friendly Material Search Section */}
      <section className="space-y-4 rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">
            <BookOpen className="h-3.5 w-3.5" />
            呈分試筆記搜尋（搵過一次就會永久收藏）
          </span>
          <h2 className="mt-1.5 text-lg font-black text-zinc-900">
            想搵邊個題目嘅寫作攻略？
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[44px] rounded-2xl border-2 px-3 py-2 text-xs font-black transition-all ${
                category === cat
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-stone-200 bg-[#FAF9F6] text-zinc-700 hover:border-emerald-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleFetchMaterial();
            }}
            placeholder="輸入想搵嘅主題，例如：一次難忘的比賽 / 描寫維多利亞港 / 感謝信…"
            className="min-h-[50px] flex-1 rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-4 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
          />
          <button
            type="button"
            disabled={searching || !query.trim()}
            onClick={() => void handleFetchMaterial()}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-black text-white shadow-[0_3px_0_0_#065f46] active:translate-y-0.5 disabled:opacity-50"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            搜尋素材
          </button>
        </div>

        {/* Popular Topic Shortcuts */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-zinc-600">熱門主題：</span>
          {QUICK_TOPICS.map((preset) => (
            <button
              key={preset.query}
              type="button"
              onClick={() => {
                setCategory(preset.category);
                setQuery(preset.query);
                void handleFetchMaterial(preset.category, preset.query);
              }}
              className="min-h-[38px] rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-emerald-100 hover:text-emerald-900"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {searchError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
            {searchError}
          </div>
        )}

        {lastResultMeta && (
          <div
            className={`flex items-center gap-2 rounded-2xl border p-3.5 text-xs font-black ${
              lastResultMeta.fromLibrary
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-sky-300 bg-sky-50 text-sky-900"
            }`}
          >
            {lastResultMeta.fromLibrary ? (
              <>
                <Zap className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  筆記庫已經收藏咗「{lastResultMeta.title}」，即刻幫你打開！
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 shrink-0 text-sky-600" />
                <span>
                  已經搵到新攻略「{lastResultMeta.title}」並自動收藏入素材庫，之後唔使再搵！
                </span>
              </>
            )}
          </div>
        )}
      </section>

      {/* Collected Materials Library (Collapsible cards + Real Chinese source names!) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-zinc-900">
            📚 已收藏素材庫（{materials.length} 份，離線亦可睇）
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(["全部", ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                  filterCat === cat
                    ? "bg-emerald-500 text-white"
                    : "border border-stone-200 bg-white text-zinc-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {visibleMaterials.map((item) => {
            const isOpen = expandedMaterialId === item.id;
            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-3xl border-2 border-stone-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedMaterialId(isOpen ? null : item.id)
                  }
                  className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-stone-50/70 sm:p-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-900">
                        {item.category}
                      </span>
                      <span className="text-[11px] font-bold text-zinc-600">
                        {item.structured_content.advanced_vocab.length} 個好詞 ·{" "}
                        {item.structured_content.sample_sentences.length} 句範句
                      </span>
                    </div>
                    <h3 className="text-base font-black text-zinc-900">
                      {item.structured_content.title}
                    </h3>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-stone-100 text-zinc-700">
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="space-y-3 border-t border-stone-100 px-4 pb-5 pt-3.5 sm:px-5">
                    <p className="text-xs font-semibold leading-relaxed text-zinc-700">
                      {item.structured_content.summary}
                    </p>

                    {item.structured_content.prompt_question && (
                      <div className="rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-950">
                        📝 真題示例：{item.structured_content.prompt_question}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {item.structured_content.advanced_vocab.map((w) => (
                        <span
                          key={w}
                          className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-900"
                        >
                          {w}
                        </span>
                      ))}
                    </div>

                    {item.structured_content.outline_tips.length > 0 && (
                      <ul className="space-y-1 rounded-2xl bg-[#FAF9F6] p-3 text-xs font-semibold text-zinc-700">
                        {item.structured_content.outline_tips.map((tip, i) => (
                          <li key={i}>• {tip}</li>
                        ))}
                      </ul>
                    )}

                    {item.structured_content.sample_sentences.length > 0 && (
                      <div className="space-y-1 text-xs font-bold text-emerald-950">
                        {item.structured_content.sample_sentences.map((s, i) => (
                          <p key={i}>「{s}」</p>
                        ))}
                      </div>
                    )}

                    {/* Real readable source attributions (no generic "參考來源 1") */}
                    {item.source_urls && item.source_urls.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-2.5">
                        <span className="text-[11px] font-bold text-zinc-600">
                          資料出處：
                        </span>
                        {item.source_urls.slice(0, 3).map((u) => (
                          <a
                            key={u}
                            href={u}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            {formatSourceLabel(u)}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Historical Graded Essays */}
      <section className="space-y-3.5 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-black text-zinc-900">
            <FileText className="h-5 w-5 text-emerald-600" />
            我的作文批改記錄（{essays.length} 篇）
          </h2>
        </div>

        {essays.length === 0 ? (
          <p className="rounded-2xl bg-[#FAF9F6] p-6 text-center text-xs font-bold text-zinc-600">
            暫時未有批改作文記錄，去「拍照批改」提交第一篇作文就會自動存喺呢度！
          </p>
        ) : (
          <div className="space-y-3">
            {essays.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-zinc-900">
                      《{e.title}》
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-900">
                      {e.total_score} / 100 分
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-zinc-600">
                    {new Date(e.created_at).toLocaleString("zh-HK")} · 內容{" "}
                    {e.score_breakdown.content}/40 · 表達{" "}
                    {e.score_breakdown.expression}/30 · 結構{" "}
                    {e.score_breakdown.structure}/20 · 錯別字標點{" "}
                    {e.score_breakdown.punctuation}/10
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void exportEssayReportPdf(
                        e,
                        progress?.student_name || "子柔"
                      )
                    }
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-black text-white active:scale-95"
                  >
                    <Download className="h-4 w-4" />
                    下載 PDF 報告
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportSingleEssayJson(e)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-50 active:scale-95"
                  >
                    <FileJson className="h-4 w-4" />
                    備份單篇
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Parent Zone — Collapsed by default so children never see backend/admin settings */}
      <section className="overflow-hidden rounded-3xl border-2 border-stone-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setParentPanelOpen((o) => !o)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-stone-50"
        >
          <span className="flex items-center gap-2 text-sm font-black text-zinc-800">
            <Lock className="h-4 w-4 text-zinc-500" />
            家長專區（小朋友名字、雲端同步與學習記錄備份）
          </span>
          {parentPanelOpen ? (
            <ChevronUp className="h-5 w-5 text-zinc-500" />
          ) : (
            <ChevronDown className="h-5 w-5 text-zinc-500" />
          )}
        </button>

        {parentPanelOpen && (
          <div className="space-y-4 border-t border-stone-200 bg-[#FAF9F6] p-5">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-black text-zinc-700">
                <User className="h-4 w-4 text-emerald-600" />
                小朋友顯示名稱（會印喺 PDF 批改報告及備份檔案）
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={studentInput}
                  onChange={(e) => setStudentInput(e.target.value)}
                  className="min-h-[46px] flex-1 rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-3.5 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleSaveStudentName}
                  className="min-h-[46px] rounded-2xl bg-zinc-900 px-4 text-xs font-black text-white active:scale-95"
                >
                  {savedNameBadge ? "已儲存 ✓" : "更新姓名"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="space-y-1 text-xs font-bold text-zinc-700">
                <div className="flex items-center gap-1.5">
                  {syncStatus.cloudSynced ? (
                    <>
                      <Cloud className="h-4 w-4 text-emerald-600" />
                      <span>跨裝置雲端同步：已連線</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="h-4 w-4 text-amber-600" />
                      <span>儲存方式：本機裝置儲存（清除瀏覽器快取前建議定期匯出備份）</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-zinc-600">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      syncStatus.aiReady ? "text-emerald-600" : "text-amber-500"
                    }`}
                  />
                  <span>
                    智能批改服務：{syncStatus.aiReady ? "已啟用" : "練習示範模式"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={syncing}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-3.5 py-2 text-xs font-extrabold text-zinc-700 hover:bg-stone-200"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                  />
                  同步資料
                </button>
                <button
                  type="button"
                  onClick={handleExportAllJson}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-[0_3px_0_0_#065f46] active:translate-y-0.5"
                >
                  <FileJson className="h-4 w-4" />
                  匯出完整學習記錄 (JSON)
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
