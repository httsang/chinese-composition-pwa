"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  Globe,
  Loader2,
  RefreshCw,
  Search,
  User,
  Zap,
} from "lucide-react";
import { exportEssayReportPdf } from "@/lib/report-export";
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

const QUICK_TOPICS: Array<{ category: MaterialCategory; query: string }> = [
  { category: "呈分試真題", query: "香港小五小六呈分試 記敘文 難忘的經歷" },
  { category: "好詞好句", query: "香港小學生 高分中文作文 心理描寫 四字詞" },
  { category: "實用文格式", query: "香港小學呈分試 實用文 書信 建議書 格式" },
  { category: "範文結構", query: "香港高小 描寫文 步移法 借景抒情" },
];

export default function ArchiveAndCachePage() {
  const [category, setCategory] = useState<MaterialCategory>("呈分試真題");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [lastResultMeta, setLastResultMeta] = useState<{
    cacheHit: boolean;
    source: string;
    title: string;
  } | null>(null);

  const [materials, setMaterials] = useState<WebMaterialCacheItem[]>([]);
  const [filterCat, setFilterCat] = useState<"全部" | MaterialCategory>("全部");
  const [essays, setEssays] = useState<EssayRecord[]>([]);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [studentInput, setStudentInput] = useState("子柔");
  const [savedNameBadge, setSavedNameBadge] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    supabaseConnected: boolean;
    geminiConfigured: boolean;
  }>({ supabaseConnected: false, geminiConfigured: false });
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const p = loadUserProgress();
    setProgress(p);
    setStudentInput(p.student_name || "子柔");
    setEssays(loadEssayRecords());
    setMaterials(loadLocalCachedMaterials());

    // Fetch live cached materials & backend status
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
            supabaseConnected: Boolean(syncJson.supabaseConnected),
            geminiConfigured: Boolean(syncJson.geminiConfigured),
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
        throw new Error(data.error || "查詢失敗");
      }

      const item = data.material as WebMaterialCacheItem;
      setLastResultMeta({
        cacheHit: Boolean(data.cacheHit),
        source: String(data.source || "cache"),
        title: item.structured_content.title,
      });

      const nextMaterials = [
        item,
        ...materials.filter((m) => m.topic_hash !== item.topic_hash),
      ];
      setMaterials(nextMaterials);
      saveLocalCachedMaterials(nextMaterials);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "無法連接素材搜尋服務（目前可能離線）"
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-zinc-900">
            🗂️ 智能素材快取中心 & 學習檔案匯出
          </h1>
          <p className="text-xs font-semibold text-zinc-500">
            先查庫後搜尋（零重複搜尋 Token）、離線瀏覽已收錄呈分試素材，並一鍵匯出標準化 JSON 學習備份
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAllJson}
          className="flex min-h-[50px] items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-black text-white shadow-[0_4px_0_0_#047857] transition-all hover:bg-emerald-600 active:translate-y-0.5"
        >
          <FileJson className="h-5 w-5" />
          匯出完整學習記錄 (JSON)
        </button>
      </div>

      {/* System Status & Student Profile Strip */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-3xl border-2 border-stone-200 bg-white p-4 shadow-sm md:col-span-6">
          <div className="mb-2 flex items-center gap-2 text-xs font-black text-zinc-700">
            <User className="h-4 w-4 text-emerald-600" />
            學生檔案名稱（同步至報告與 JSON 匯出）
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

        <div className="flex flex-col justify-between gap-2 rounded-3xl border-2 border-stone-200 bg-white p-4 shadow-sm md:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              {syncStatus.supabaseConnected ? (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
                  <Cloud className="h-3.5 w-3.5" />
                  Supabase 跨裝置實時同步已連線
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                  <CloudOff className="h-3.5 w-3.5" />
                  本地離線模式（填入 Supabase Key 即啟用跨裝置同步）
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="flex min-h-[38px] items-center gap-1 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-stone-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              立即同步
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] font-bold text-zinc-500">
            <span>
              AI 批改引擎：
              {syncStatus.geminiConfigured ? "✅ Gemini 已啟用" : "🧪 示範模式"}
            </span>
            <span>·</span>
            <span>已快取素材：{materials.length} 份</span>
            <span>·</span>
            <span>已批改作文：{essays.length} 篇</span>
          </div>
        </div>
      </section>

      {/* Module D1: Smart Cache-First Search Bar */}
      <section className="space-y-4 rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
              <Database className="h-3.5 w-3.5" />
              先查庫、後搜尋去重機制 (/api/fetch-materials)
            </span>
            <h2 className="mt-1.5 text-lg font-black text-zinc-900">
              搜集香港高小呈分試真題與高分素材（搜一次、永久複用）
            </h2>
          </div>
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
            placeholder="輸入呈分試主題，例如：一次難忘的比賽 / 描寫維多利亞港 / 實用文感謝信…"
            className="min-h-[50px] flex-1 rounded-2xl border-2 border-stone-200 bg-[#FAF9F6] px-4 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500 focus:bg-white"
          />
          <button
            type="button"
            disabled={searching || !query.trim()}
            onClick={() => void handleFetchMaterial()}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-6 text-sm font-black text-white shadow-[0_3px_0_0_#3f3f46] active:translate-y-0.5 disabled:opacity-50"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            查庫／搜尋素材
          </button>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-zinc-400">快速測試快取命中：</span>
          {QUICK_TOPICS.map((preset) => (
            <button
              key={preset.query}
              type="button"
              onClick={() => {
                setCategory(preset.category);
                setQuery(preset.query);
                void handleFetchMaterial(preset.category, preset.query);
              }}
              className="rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-emerald-100 hover:text-emerald-800"
            >
              {preset.category}：{preset.query.slice(0, 12)}…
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
              lastResultMeta.cacheHit
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-sky-300 bg-sky-50 text-sky-900"
            }`}
          >
            {lastResultMeta.cacheHit ? (
              <>
                <Zap className="h-4 w-4 text-emerald-600" />
                <span>
                  命中快取 (Cache Hit)！直接毫秒級載入「{lastResultMeta.title}」，零重複外部搜尋、零額外 Token 消耗。
                </span>
              </>
            ) : (
              <>
                <Globe className="h-4 w-4 text-sky-600" />
                <span>
                  新收錄素材「{lastResultMeta.title}」並已永久寫入 web_material_cache，日後重複查詢即享零 Token 載入！
                </span>
              </>
            )}
          </div>
        )}
      </section>

      {/* Cached Materials Library */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-zinc-900">
            📦 已收錄素材庫（{materials.length} 份，支援離線查閱）
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(["全部", ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                  filterCat === cat
                    ? "bg-emerald-500 text-white"
                    : "bg-white text-zinc-600 border border-stone-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleMaterials.map((item) => (
            <article
              key={item.id}
              className="space-y-3 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-black text-emerald-800">
                  {item.category}
                </span>
                <span className="flex items-center gap-1 text-[11px] font-bold text-zinc-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  已複用 {item.usage_count} 次
                </span>
              </div>

              <div>
                <h3 className="text-base font-black text-zinc-900">
                  {item.structured_content.title}
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-zinc-600">
                  {item.structured_content.summary}
                </p>
              </div>

              {item.structured_content.prompt_question && (
                <div className="rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-950">
                  📝 真題示例：{item.structured_content.prompt_question}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {item.structured_content.advanced_vocab.map((w) => (
                  <span
                    key={w}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800"
                  >
                    {w}
                  </span>
                ))}
              </div>

              {item.structured_content.outline_tips.length > 0 && (
                <ul className="space-y-1 rounded-2xl bg-[#FAF9F6] p-3 text-xs font-medium text-zinc-700">
                  {item.structured_content.outline_tips.map((tip, i) => (
                    <li key={i}>• {tip}</li>
                  ))}
                </ul>
              )}

              {item.structured_content.sample_sentences.length > 0 && (
                <div className="space-y-1 text-xs font-bold text-emerald-900">
                  {item.structured_content.sample_sentences.map((s, i) => (
                    <p key={i}>「{s}」</p>
                  ))}
                </div>
              )}

              {item.source_urls && item.source_urls.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-2">
                  {item.source_urls.slice(0, 3).map((u, idx) => (
                    <a
                      key={u}
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      參考來源 {idx + 1}
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Historical Graded Essays & Single Essay Export */}
      <section className="space-y-3.5 rounded-3xl border-2 border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-black text-zinc-900">
            <FileText className="h-5 w-5 text-emerald-600" />
            過往作文批改檔案（{essays.length} 篇）
          </h2>
          <button
            type="button"
            onClick={handleExportAllJson}
            className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-100"
          >
            <Download className="h-3.5 w-3.5" />
            全部打包下載 JSON
          </button>
        </div>

        {essays.length === 0 ? (
          <p className="rounded-2xl bg-[#FAF9F6] p-6 text-center text-xs font-bold text-zinc-500">
            暫時未有批改作文記錄，去「拍照批改」提交第一篇作文即可永久存檔並匯出 JSON / PDF！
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
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800">
                      {e.total_score} / 100 分
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-zinc-500">
                    {new Date(e.created_at).toLocaleString("zh-HK")} · 內容{" "}
                    {e.score_breakdown.content}/40 · 表達{" "}
                    {e.score_breakdown.expression}/30 · 結構{" "}
                    {e.score_breakdown.structure}/20 · 標點{" "}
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
                    className="flex min-h-[42px] items-center gap-1 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-black text-white active:scale-95"
                  >
                    <Download className="h-3.5 w-3.5" />
                    下載 PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportSingleEssayJson(e)}
                    className="flex min-h-[42px] items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-50 active:scale-95"
                  >
                    <FileJson className="h-3.5 w-3.5" />
                    匯出單篇 JSON
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
