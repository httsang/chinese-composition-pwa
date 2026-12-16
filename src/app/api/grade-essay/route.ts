import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import {
  GEMINI_MODEL,
  extractJsonFromText,
  getGeminiClient,
  hasGeminiApiKey,
} from "@/lib/gemini";
import { getServerSupabase } from "@/lib/supabase";
import { normalizeHkChinese } from "@/lib/xp-rules";
import type {
  DetectedTypo,
  EssayRecord,
  ScoreBreakdown,
  SentenceUpgrade,
} from "@/types/composition";

interface GradeRequestBody {
  title?: string;
  text?: string;
  images?: string[]; // data:image/...;base64,...
  forceDemo?: boolean;
}

interface GeminiGradeOutput {
  title: string;
  transcribed_text: string;
  total_score: number;
  score_breakdown: ScoreBreakdown;
  strengths: string[];
  improvements: string[];
  typos: DetectedTypo[];
  sentence_upgrades: SentenceUpgrade[];
  teacher_comment: string;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(Number(n) || 0)));
}

function buildDemoGrade(title: string, text: string, hasImages: boolean): GeminiGradeOutput {
  const sampleText =
    text.trim() ||
    "每天上學時，我都會經過操場。操場旁邊有一棵很大的樹，也有很多監色的長凳。小息時，大家跑到操場，我看見同學們玩得很開心，也可以聽到大家的笑聲。今天我跌到了，好在同學扶起我，我覺得好感動。";

  const detectedTypos: DetectedTypo[] = [];
  const commonChecks: Array<[string, string, string, string]> = [
    [
      "監色",
      "監",
      "藍",
      "形近錯字：「藍」（laam4，草花頭，指顏色）同「監」（gaam1，指監督）字形相近但讀音不同，寫顏色記得加草花頭！",
    ],
    ["跌到", "到", "倒", "同音別字：「跌倒」要用人字旁的「倒」"],
    [
      "其怪",
      "其",
      "奇",
      "同音別字：「奇怪」指特別、不尋常，應寫作「奇」（「其」常用於「其實、其他」）",
    ],
    ["再操場", "再", "在", "同音別字：表示地點應寫作「在」（「再」表示重複）"],
    ["拔開", "拔", "撥", "形近錯字：輕輕分開應寫作「撥開」（「拔」指用力拉出）"],
  ];

  for (const [pattern, wrong, correct, explanation] of commonChecks) {
    if (sampleText.includes(pattern)) {
      detectedTypos.push({
        wrong_char: wrong,
        correct_char: correct,
        context_phrase: pattern.replace(wrong, "__"),
        explanation,
      });
    }
  }

  if (detectedTypos.length === 0) {
    detectedTypos.push({
      wrong_char: "監",
      correct_char: "藍",
      context_phrase: "__色的長凳",
      explanation:
        "形近錯字提醒：「藍」（laam4，草花頭，指顏色）與「監」（gaam1）字形相近但讀音不同。",
    });
  }

  const bannedCount = (sampleText.match(/[有看聽好很]/g) || []).length;
  const content = 30;
  const expression = Math.max(18, 24 - Math.min(6, Math.floor(bannedCount / 2)));
  const structure = 16;
  const punctuation = Math.max(6, 9 - detectedTypos.length);
  const total_score = content + expression + structure + punctuation;

  return {
    title: title.trim() || (hasImages ? "校園風景（手寫示範批改）" : "我的校園生活"),
    transcribed_text: sampleText,
    total_score,
    score_breakdown: { content, expression, structure, punctuation },
    strengths: [
      "文章脈絡清晰，能按時間或空間順序交代事件經過。",
      "具備基本校園生活素材，情感真摯自然。",
    ],
    improvements: [
      bannedCount > 0
        ? `文中出現 ${bannedCount} 次平淡字詞（如「有、看、聽、好、很」），建議換成精準動詞與四字成語。`
        : "可加入更多「五感描寫」（視、聽、嗅、味、觸）讓畫面更立體。",
      "結尾可運用「反問句」或「借景抒情」昇華主題，避免草草收尾。",
    ],
    typos: detectedTypos,
    sentence_upgrades: [
      {
        original:
          sampleText.split("。").filter(Boolean)[0] + "。" ||
          "小息時，大家跑到操場，我看見同學們玩得很開心。",
        upgraded:
          "清脆的鐘聲一響，原本寧靜的操場瞬間沸騰起來！有的同學在球場揮汗如雨，有的在樹蔭下談笑風生，此起彼落的歡笑聲為校園注入無限朝氣。",
        technique: "聽覺描寫＋排比＋四字成語",
      },
      {
        original:
          sampleText.split("。").filter(Boolean).slice(-1)[0] + "。" ||
          "今天我跌到了，好在同學扶起我，我覺得好感動。",
        upgraded:
          "就在我跌倒在地、手足無措之際，同學毫不猶豫地伸出援手。看著他關切的眼神，一股暖流頓時湧上心頭——這難道不是校園裡最珍貴的友誼嗎？",
        technique: "動作細節＋心理刻畫＋反問豹尾",
      },
    ],
    teacher_comment:
      "【示範模式批改】整體結構穩健，只要把「有、看、聽、好、很」替換成具體感官描寫，並加強結尾情感昇華，極有機會衝上 85 分 A 級！（設定 GEMINI_API_KEY 後即可啟用真 AI 視覺 OCR 逐字批改）",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GradeRequestBody;
    const rawTitle = (body.title || "").trim();
    const rawText = (body.text || "").trim();
    const images = Array.isArray(body.images) ? body.images.slice(0, 6) : [];

    if (!rawText && images.length === 0) {
      return NextResponse.json(
        { error: "請上傳手寫作文相片或輸入作文文字內容。" },
        { status: 400 }
      );
    }

    const supabase = getServerSupabase();
    const uploadedImageUrls: string[] = [];

    // Upload handwritten images to Supabase Storage if configured
    if (supabase && images.length > 0) {
      for (let i = 0; i < images.length; i++) {
        const parsed = parseDataUrl(images[i]);
        if (!parsed) continue;
        const ext = parsed.mimeType.includes("png") ? "png" : "jpg";
        const path = `essays/${Date.now()}-${i}.${ext}`;
        const buffer = Buffer.from(parsed.data, "base64");
        const { error: uploadErr } = await supabase.storage
          .from("essay-images")
          .upload(path, buffer, {
            contentType: parsed.mimeType,
            upsert: false,
          });
        if (!uploadErr) {
          const { data: pub } = supabase.storage
            .from("essay-images")
            .getPublicUrl(path);
          if (pub?.publicUrl) {
            uploadedImageUrls.push(pub.publicUrl);
          }
        }
      }
    }

    let graded: GeminiGradeOutput;
    let isDemo = false;

    if (body.forceDemo || !hasGeminiApiKey()) {
      graded = buildDemoGrade(rawTitle, rawText, images.length > 0);
      isDemo = true;
    } else {
      const ai = getGeminiClient();

      const promptParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [
        {
          text: `你是一位資深的香港小學五、六年級（小五小六呈分試）中文科主任及作文閱卷老師。
請仔細閱讀學生提交的手寫原稿紙相片及／或文字作文，使用**香港繁體中文（書面語）**進行精準批改。

要求：
1. 全文回覆（包括轉錄、評語、A 級改寫示範）必須使用**香港標準繁體中文**，特別注意一律使用「著」（例如「佇立著」、「看著」），嚴禁使用異體字「着」。
2. 若有圖片，先準確 OCR 轉錄全文為繁體中文，保留學生原本寫錯的別字於 transcribed_text 中（方便後續紅筆對照），若同時有輸入文字則以圖片手寫內容與文字整合。
3. 嚴格按香港高小呈分試四維度評分（總分 100）：
   - content（內容，滿分 40）
   - expression（表達與文采，滿分 30）
   - structure（結構佈局，滿分 20）
   - punctuation（字體、錯別字與標點，滿分 10）：**每發現 1 個錯別字必須至少扣 1 分**（例如有 1 個錯字最多 9/10，有 2 個錯字最多 8/10，絕不可有錯別字仍給予 10/10 滿分！）。
4. 找出文中所有錯別字（包括同音別字如「到/倒、在/再、的/得」及形近錯字如「藍/監、拔/撥」），填入 typos 陣列，context_phrase 用 "__" 代替該字（例如 "__色的長凳"）。explanation 必須準確區分「同音別字」與「形近錯字」，切勿把讀音不同的形近字（例如監 gaam1／藍 laam4）誤稱為同音字！
5. 挑選文中較平淡或重複使用「有、看、聽、好、很」的 1 至 2 個段落／句子，提供高對比「B 級 → A 級升級對照」（sentence_upgrades），示範如何加入五感描寫、四字詞、連接詞與修辭（明喻/擬人/排比/反問/設問/疊字）。
6. strengths（2-4 點具體優點）與 improvements（2-4 點具體可執行改進建議）語氣鼓勵且專業。
7. 學生自訂題目：${rawTitle || "（請根據作文內容自動擬定或讀取原稿紙題目）"}
${rawText ? `\n學生輸入文字：\n${rawText}` : ""}`,
        },
      ];

      for (const img of images) {
        const parsed = parseDataUrl(img);
        if (parsed) {
          promptParts.push({
            inlineData: {
              mimeType: parsed.mimeType,
              data: parsed.data,
            },
          });
        }
      }

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: "user", parts: promptParts }],
        config: {
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              transcribed_text: { type: Type.STRING },
              total_score: { type: Type.INTEGER },
              score_breakdown: {
                type: Type.OBJECT,
                properties: {
                  content: { type: Type.INTEGER },
                  expression: { type: Type.INTEGER },
                  structure: { type: Type.INTEGER },
                  punctuation: { type: Type.INTEGER },
                },
                required: ["content", "expression", "structure", "punctuation"],
              },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              typos: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    wrong_char: { type: Type.STRING },
                    correct_char: { type: Type.STRING },
                    context_phrase: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ["wrong_char", "correct_char", "context_phrase"],
                },
              },
              sentence_upgrades: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    upgraded: { type: Type.STRING },
                    technique: { type: Type.STRING },
                  },
                  required: ["original", "upgraded", "technique"],
                },
              },
              teacher_comment: { type: Type.STRING },
            },
            required: [
              "title",
              "transcribed_text",
              "total_score",
              "score_breakdown",
              "strengths",
              "improvements",
              "typos",
              "sentence_upgrades",
              "teacher_comment",
            ],
          },
        },
      });

      const responseText = response.text || "";
      graded = extractJsonFromText<GeminiGradeOutput>(responseText);
    }

    const normalizedTypos: DetectedTypo[] = Array.isArray(graded.typos)
      ? graded.typos
          .filter((t) => t && t.wrong_char && t.correct_char && t.wrong_char !== t.correct_char)
          .map((t) => ({
            wrong_char: t.wrong_char.trim(),
            correct_char: t.correct_char.trim(),
            context_phrase: normalizeHkChinese(t.context_phrase || ""),
            explanation: t.explanation
              ? normalizeHkChinese(t.explanation)
              : undefined,
          }))
      : [];

    const content = clamp(graded.score_breakdown?.content, 0, 40);
    const expression = clamp(graded.score_breakdown?.expression, 0, 30);
    const structure = clamp(graded.score_breakdown?.structure, 0, 20);
    // 強制錯別字扣分規則：每有 1 個錯字，字體標點最高分至少扣 1 分（絕不可有錯字仍 10/10）
    const maxPunctuationAllowed = Math.max(0, 10 - normalizedTypos.length);
    const punctuation = Math.min(
      clamp(graded.score_breakdown?.punctuation, 0, 10),
      maxPunctuationAllowed
    );
    const total_score = content + expression + structure + punctuation;

    const record: EssayRecord = {
      id: crypto.randomUUID(),
      title: normalizeHkChinese(rawTitle || graded.title || "未命名作文"),
      image_urls: uploadedImageUrls.length > 0 ? uploadedImageUrls : images.slice(0, 2),
      transcribed_text: graded.transcribed_text || rawText,
      total_score,
      score_breakdown: { content, expression, structure, punctuation },
      strengths: Array.isArray(graded.strengths)
        ? graded.strengths.map(normalizeHkChinese)
        : [],
      improvements: Array.isArray(graded.improvements)
        ? graded.improvements.map(normalizeHkChinese)
        : [],
      sentence_upgrades: Array.isArray(graded.sentence_upgrades)
        ? graded.sentence_upgrades.map((u) => ({
            original: normalizeHkChinese(u.original),
            upgraded: normalizeHkChinese(u.upgraded),
            technique: normalizeHkChinese(u.technique),
          }))
        : [],
      typos: normalizedTypos,
      teacher_comment: normalizeHkChinese(graded.teacher_comment || ""),
      is_demo: isDemo,
      created_at: new Date().toISOString(),
    };

    // Persist essay record & typos to Supabase if configured
    if (supabase) {
      const { data: inserted } = await supabase
        .from("essay_records")
        .insert({
          title: record.title,
          image_urls: uploadedImageUrls,
          transcribed_text: record.transcribed_text,
          total_score: record.total_score,
          score_breakdown: record.score_breakdown,
          strengths: record.strengths,
          improvements: record.improvements,
          sentence_upgrades: record.sentence_upgrades,
        })
        .select("id, created_at")
        .single();

      if (inserted?.id) {
        record.id = inserted.id;
        record.created_at = inserted.created_at || record.created_at;
      }

      if (record.typos && record.typos.length > 0) {
        for (const typo of record.typos) {
          if (!typo.wrong_char || !typo.correct_char) continue;
          await supabase.from("typo_bank").upsert(
            {
              wrong_char: typo.wrong_char,
              correct_char: typo.correct_char,
              context_phrase: typo.context_phrase,
              correct_streak: 0,
              is_mastered: false,
            },
            { onConflict: "wrong_char,correct_char,context_phrase" }
          );
        }
      }
    }

    return NextResponse.json({ record });
  } catch (err) {
    console.error("[/api/grade-essay] error:", err);
    const rawMsg = err instanceof Error ? err.message : String(err);
    const safeDetail = rawMsg.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED]").slice(0, 180);
    const isGeo = /location is not supported|FAILED_PRECONDITION/i.test(rawMsg);
    const friendly = isGeo
      ? "目前連線地區暫未獲 Gemini API 支援，請開啟 VPN / 檢查節點設定後再試。"
      : rawMsg.includes("NOT_FOUND")
        ? `Gemini 模型（${GEMINI_MODEL}）暫不可用，請檢查 .env.local 嘅 GEMINI_MODEL 設定。`
        : rawMsg.includes("API_KEY") || rawMsg.includes("401") || rawMsg.includes("403")
          ? "Gemini API Key 無效或未授權，請檢查 .env.local 設定。"
          : rawMsg.includes("429") || rawMsg.includes("RESOURCE_EXHAUSTED")
            ? "AI 請求次數暫時達到上限，請稍候片刻再試。"
            : `作文批改服務暫時未能回應（${safeDetail}）`;
    return NextResponse.json({ error: friendly }, { status: 500 });
  }
}
