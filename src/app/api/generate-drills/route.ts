import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import {
  GEMINI_MODEL,
  extractJsonFromText,
  getGeminiClient,
  hasGeminiApiKey,
} from "@/lib/gemini";
import { normalizeHkChinese } from "@/lib/xp-rules";
import type {
  RhetoricTemplate,
  SceneCategory,
  VocabChallenge,
  VocabLevel,
} from "@/types/composition";

const LEVEL_GUIDANCE: Record<VocabLevel, string> = {
  basic:
    "【基礎入門程度（適合小四至小五上）】詞彙必須淺白易明、日常高頻（例如：寬敞明亮、眉開眼笑、香噴噴、驚喜地發現、清脆悅耳、飛奔出去、十分珍貴），切忌過於艱深冷僻的成語。",
  standard:
    "【呈分試標準程度（適合小五、小六）】採用香港高小呈分試常考四字成語與生動動詞（例如：佇立著、映入眼簾、此起彼落、震耳欲聾、目不轉睛、心急如焚、瀰漫著）。",
  advanced:
    "【拔尖衝星程度（衝刺 85+ 分 A 級）】採用富畫面感與感染力的高階成語及描寫詞組（例如：波光粼粼、摩肩接踵、扣人心弦、豁然開朗、無微不至、流連忘返）。",
};

const VALID_SCENES: SceneCategory[] = [
  "校園生活",
  "家庭親情",
  "戶外活動",
  "挫折成長",
];

function sanitizeScene(s?: string): SceneCategory {
  if (s && VALID_SCENES.includes(s as SceneCategory)) return s as SceneCategory;
  return "校園生活";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      kind: "vocab" | "rhetoric";
      level?: VocabLevel;
      rhetoricName?: RhetoricTemplate["name"];
      existingPrompts?: string[];
    };

    if (!hasGeminiApiKey()) {
      return NextResponse.json(
        {
          error:
            "未設定 GEMINI_API_KEY，暫時只可使用內置題庫（已含 24 題分級詞彙及 18 題修辭積木）。",
        },
        { status: 503 }
      );
    }

    const ai = getGeminiClient();
    const avoidList = (body.existingPrompts || []).slice(0, 12).join("；");

    if (body.kind === "vocab") {
      const level: VocabLevel =
        body.level === "standard" || body.level === "advanced"
          ? body.level
          : "basic";

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `你是香港小學中文科老師，請為「詞彙升級工廠（禁詞挑戰）」生成 3 條全新、不可重複的練習題，使用 100% 香港標準繁體中文書面語（必須寫「著」如「佇立著、看著」，切勿寫「着」）。

難度要求：${LEVEL_GUIDANCE[level]}
每題要求：
- banned_word 必須是 "有"、"看"、"聽"、"好"、"很" 之一
- plain_sentence 為一條平淡小學句子，必須完整包含 highlight_segment（包含該禁詞的短語）
- scene 必須是 "校園生活"、"家庭親情"、"戶外活動"、"挫折成長" 之一
- cards 剛好 3 張：只有 1 張 is_best 為 true（最貼切升級詞），其餘 2 張 is_best 為 false（詞義或感官錯配的干擾詞）
- 切勿重複以下已有句子：${avoidList || "無"}`,
        config: {
          temperature: 0.75,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              challenges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    banned_word: { type: Type.STRING },
                    plain_sentence: { type: Type.STRING },
                    highlight_segment: { type: Type.STRING },
                    scene: { type: Type.STRING },
                    cards: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          low_word: { type: Type.STRING },
                          high_word: { type: Type.STRING },
                          meaning: { type: Type.STRING },
                          upgraded_sentence: { type: Type.STRING },
                          is_best: { type: Type.BOOLEAN },
                        },
                        required: [
                          "low_word",
                          "high_word",
                          "meaning",
                          "upgraded_sentence",
                          "is_best",
                        ],
                      },
                    },
                  },
                  required: [
                    "banned_word",
                    "plain_sentence",
                    "highlight_segment",
                    "scene",
                    "cards",
                  ],
                },
              },
            },
            required: ["challenges"],
          },
        },
      });

      const parsed = extractJsonFromText<{
        challenges: Array<Omit<VocabChallenge, "id" | "level">>;
      }>(response.text || "");

      const now = Date.now();
      const xp = level === "basic" ? 20 : level === "standard" ? 25 : 35;
      const items: VocabChallenge[] = (parsed.challenges || [])
        .filter((c) => c.plain_sentence && Array.isArray(c.cards) && c.cards.length === 3)
        .map((c, idx) => {
          const banned = (["有", "看", "聽", "好", "很"].includes(c.banned_word)
            ? c.banned_word
            : "很") as VocabChallenge["banned_word"];
          // Shuffle cards slightly so the best answer isn't always first
          const mappedCards = c.cards.map((card, cIdx) => ({
            ...card,
            low_word: normalizeHkChinese(card.low_word),
            high_word: normalizeHkChinese(card.high_word),
            meaning: normalizeHkChinese(card.meaning),
            upgraded_sentence: normalizeHkChinese(card.upgraded_sentence),
            id: `ai-vc-${now}-${idx}-${cIdx}`,
            bonus_xp: card.is_best ? xp : 5,
          }));
          mappedCards.sort(() => Math.random() - 0.5);
          return {
            id: `ai-vc-${now}-${idx}`,
            level,
            banned_word: banned,
            plain_sentence: normalizeHkChinese(c.plain_sentence),
            highlight_segment: normalizeHkChinese(c.highlight_segment || banned),
            scene: sanitizeScene(c.scene),
            cards: mappedCards,
          };
        });

      return NextResponse.json({ challenges: items });
    }

    // kind === "rhetoric"
    const rhetoricName: RhetoricTemplate["name"] =
      body.rhetoricName || "明喻";

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `你是香港高小呈分試中文老師，請為「修辭積木工坊」的「${rhetoricName}」修辭，設計 2 條全新且適合香港小五、小六學生的完形填空句式題目（100% 香港繁體中文書面語）。

格式要求：
- topic_tag：4-6 字場景主題標籤（例如：運動會接力、颱風過後、圖書館晨讀）
- scene：必須是 "校園生活"、"家庭親情"、"戶外活動"、"挫折成長" 之一
- blanks：剛好 3 個積木空位，每個積木提供 3 個高分 suggestions
- template_parts：剛好 4 段文字字串（對應 3 個空位前後拼接，template_parts[0] + blank0 + template_parts[1] + blank1 + template_parts[2] + blank2 + template_parts[3] 必須組合成通順優美的完整句子）
- model_sentence：填入建議詞後的完整示範靚句
- 切勿重複以下主題：${avoidList || "無"}`,
      config: {
        temperature: 0.75,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            templates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic_tag: { type: Type.STRING },
                  formula: { type: Type.STRING },
                  tip: { type: Type.STRING },
                  scene: { type: Type.STRING },
                  template_parts: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  blanks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        label: { type: Type.STRING },
                        placeholder: { type: Type.STRING },
                        suggestions: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                      required: ["label", "placeholder", "suggestions"],
                    },
                  },
                  model_sentence: { type: Type.STRING },
                },
                required: [
                  "topic_tag",
                  "formula",
                  "tip",
                  "scene",
                  "template_parts",
                  "blanks",
                  "model_sentence",
                ],
              },
            },
          },
          required: ["templates"],
        },
      },
    });

    const parsed = extractJsonFromText<{
      templates: Array<Omit<RhetoricTemplate, "id" | "name">>;
    }>(response.text || "");

    const now = Date.now();
    const templates: RhetoricTemplate[] = (parsed.templates || [])
      .filter(
        (t) =>
          Array.isArray(t.blanks) &&
          t.blanks.length === 3 &&
          Array.isArray(t.template_parts) &&
          t.template_parts.length === 4
      )
      .map((t, idx) => ({
        ...t,
        topic_tag: normalizeHkChinese(t.topic_tag),
        formula: normalizeHkChinese(t.formula),
        tip: normalizeHkChinese(t.tip),
        template_parts: t.template_parts.map(normalizeHkChinese),
        blanks: t.blanks.map((b) => ({
          label: normalizeHkChinese(b.label),
          placeholder: normalizeHkChinese(b.placeholder),
          suggestions: b.suggestions.map(normalizeHkChinese),
        })),
        model_sentence: normalizeHkChinese(t.model_sentence),
        id: `ai-rh-${now}-${idx}`,
        name: rhetoricName,
        scene: sanitizeScene(t.scene),
      }));

    return NextResponse.json({ templates });
  } catch (err) {
    console.error("[/api/generate-drills] error:", err);
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isGeo = /location is not supported|FAILED_PRECONDITION/i.test(rawMsg);
    return NextResponse.json(
      {
        error: isGeo
          ? "目前本機地區暫未獲 Gemini 支援（部署上 Cloudflare 台灣節點後可直接使用 AI 出新題）。"
          : "AI 出新題暫時未能連線，請先使用內置豐富題庫或稍後再試。",
      },
      { status: 500 }
    );
  }
}
