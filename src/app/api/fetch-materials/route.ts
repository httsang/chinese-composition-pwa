import { NextRequest, NextResponse } from "next/server";
import {
  GEMINI_MODEL,
  extractJsonFromText,
  getGeminiClient,
  hasGeminiApiKey,
} from "@/lib/gemini";
import {
  buildTopicHash,
  findCachedMaterial,
  listCachedMaterials,
  saveCachedMaterial,
} from "@/lib/server-material-cache";
import { normalizeHkChinese } from "@/lib/xp-rules";
import type {
  MaterialCategory,
  StructuredMaterialContent,
} from "@/types/composition";

const VALID_CATEGORIES: MaterialCategory[] = [
  "呈分試真題",
  "好詞好句",
  "範文結構",
  "實用文格式",
];

function sanitizeCategory(input?: string): MaterialCategory {
  if (input && VALID_CATEGORIES.includes(input as MaterialCategory)) {
    return input as MaterialCategory;
  }
  return "呈分試真題";
}

export async function GET(req: NextRequest) {
  try {
    const categoryParam = req.nextUrl.searchParams.get("category") || undefined;
    const category = categoryParam ? sanitizeCategory(categoryParam) : undefined;
    const materials = await listCachedMaterials(category);
    return NextResponse.json({
      materials,
      total: materials.length,
    });
  } catch (err) {
    console.error("[GET /api/fetch-materials] error:", err);
    return NextResponse.json(
      { error: "無法讀取已快取素材庫" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      category?: string;
      query?: string;
    };

    const category = sanitizeCategory(body.category);
    const searchQuery = (body.query || "").trim();

    if (!searchQuery) {
      return NextResponse.json(
        { error: "請輸入想搜尋嘅香港呈分試主題或關鍵字。" },
        { status: 400 }
      );
    }

    // STEP 1: 先查庫（Cache Hit 嚴禁重複調用外部搜尋 API）
    const cached = await findCachedMaterial(category, searchQuery);
    if (cached) {
      return NextResponse.json({
        cacheHit: true,
        source: "cache",
        material: cached,
      });
    }

    // STEP 2: 未命中快取 (Cache Miss) 才調用 Gemini + Google Search Grounding
    const topicHash = buildTopicHash(category, searchQuery);
    let structured: StructuredMaterialContent;
    let sourceUrls: string[] = [];
    let source: "gemini_search" | "offline_fallback" = "gemini_search";

    if (!hasGeminiApiKey()) {
      source = "offline_fallback";
      structured = {
        title: `【${category}】${searchQuery} — 呈分試高分攻略（離線預設整理）`,
        grade_level: "小五至小六（呈分試）",
        summary: `針對「${searchQuery}」主題整理的香港高小呈分試寫作重點，建議結合四段式「鳳頭、豬肚、豹尾」與五感描寫作答。`,
        prompt_question: `試以「${searchQuery}」為主題，寫一篇不少於 350 字的文章，清楚交代經過並抒發個人體會。`,
        outline_tips: [
          "鳳頭：用設問或畫面描寫直接破題，切忌冗長鋪墊。",
          "豬肚一：簡潔交代背景與人物關係。",
          "豬肚二：聚焦最深刻的一個片段，加入動作、神態與五感細節。",
          "豹尾：用反問或感悟句扣題收束，避免有景無情。",
        ],
        advanced_vocab: [
          "映入眼簾",
          "此起彼落",
          "百感交集",
          "豁然開朗",
          "一絲不苟",
          "銘記於心",
        ],
        sample_sentences: [
          `每當回想起與「${searchQuery}」有關的那一天，當時的情景依然歷歷在目。`,
          "原來只要用心觀察身邊的人與事，平凡的日常也能閃耀動人的光芒。",
        ],
        key_points: [
          "避免重複使用「有、看、聽、好、很」",
          "每段至少運用一個四字詞或修辭手法（明喻／擬人／排比／反問）",
        ],
      };
    } else {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `請透過 Google 搜尋香港小學五、六年級（呈分試）中文作文資源，針對分類「${category}」及主題「${searchQuery}」，整理一份適合小學生溫習嘅繁體中文結構化學習卡。

請嚴格輸出純 JSON（不要加上額外解釋），格式如下：
{
  "title": "吸引而清晰的標題",
  "grade_level": "小五至小六（呈分試）",
  "summary": "100字以內核心要點總結",
  "prompt_question": "一條具代表性的香港呈分試模擬或真題題目",
  "outline_tips": ["鳳頭建議", "豬肚一建議", "豬肚二建議", "豹尾建議"],
  "advanced_vocab": ["6至8個高分四字成語或精準動詞"],
  "sample_sentences": ["2至3句可直接借鏡的高分A級範句"],
  "key_points": ["2至3個常見失分陷阱與呈分試貼士"]
}`,
        config: {
          temperature: 0.3,
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = response.text || "";
      const parsed = extractJsonFromText<StructuredMaterialContent>(rawText);
      structured = {
        title: normalizeHkChinese(parsed.title || ""),
        grade_level: normalizeHkChinese(parsed.grade_level || "小五至小六（呈分試）"),
        summary: normalizeHkChinese(parsed.summary || ""),
        prompt_question: parsed.prompt_question
          ? normalizeHkChinese(parsed.prompt_question)
          : undefined,
        outline_tips: (parsed.outline_tips || []).map(normalizeHkChinese),
        advanced_vocab: (parsed.advanced_vocab || []).map(normalizeHkChinese),
        sample_sentences: (parsed.sample_sentences || []).map(normalizeHkChinese),
        key_points: (parsed.key_points || []).map(normalizeHkChinese),
      };

      // Extract grounded source URLs if returned by Google Search Grounding
      const candidates = response.candidates as
        | Array<{
            groundingMetadata?: {
              groundingChunks?: Array<{ web?: { uri?: string } }>;
            };
          }>
        | undefined;
      const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      sourceUrls = Array.from(
        new Set(
          chunks
            .map((c) => c.web?.uri)
            .filter((u): u is string => Boolean(u && u.startsWith("http")))
        )
      ).slice(0, 6);
    }

    const saved = await saveCachedMaterial({
      topic_hash: topicHash,
      category,
      search_query: searchQuery,
      structured_content: structured,
      source_urls: sourceUrls,
    });

    return NextResponse.json({
      cacheHit: false,
      source,
      material: saved,
    });
  } catch (err) {
    console.error("[POST /api/fetch-materials] error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `搜尋素材失敗：${err.message}`
            : "搜尋素材時發生錯誤，請稍後再試。",
      },
      { status: 500 }
    );
  }
}
