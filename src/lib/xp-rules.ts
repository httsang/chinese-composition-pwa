import type {
  EssayRecord,
  GoldSentenceItem,
  OutlineDraft,
  TypoBankItem,
  UserProgress,
} from "@/types/composition";

export interface XpRuleItem {
  action: string;
  reward: string;
  detail: string;
}

export const XP_RULES: XpRuleItem[] = [
  {
    action: "🌱 詞彙升級（基礎入門）",
    reward: "+20 XP",
    detail: "答啱 1 題加 20 XP；連對 Combo 每層額外 +5 XP；答錯 +0 XP",
  },
  {
    action: "🌿 詞彙升級（呈分試標準）",
    reward: "+25 XP",
    detail: "答啱 1 題加 25 XP；連對 Combo 每層額外 +5 XP；答錯 +0 XP",
  },
  {
    action: "🔥 詞彙升級（拔尖衝星）",
    reward: "+35 XP",
    detail: "答啱 1 題加 35 XP；連對 Combo 每層額外 +5 XP；答錯 +0 XP",
  },
  {
    action: "🧱 修辭積木合成金句",
    reward: "+35 XP",
    detail: "填齊 3 塊積木並存入「我的金句庫」即得 35 XP",
  },
  {
    action: "📋 完成 5 分鐘四格大綱",
    reward: "+45 XP",
    detail: "完成鳳頭、豬肚一、豬肚二、豹尾全部四格即得 45 XP",
  },
  {
    action: "🚨 錯字通緝令答啱 1 題",
    reward: "+15 XP",
    detail: "連對 3 次標記「已掌握」；答錯 +0 XP 並重設連對",
  },
  {
    action: "📸 提交作文批改",
    reward: "+60 XP",
    detail: "每完成一篇手寫或文字作文批改即得 60 XP",
  },
  {
    action: "🏅 解鎖「今日作文小狀元」星章",
    reward: "+50 XP",
    detail: "同日完成全部 3 關（詞彙 3 題＋修辭 1 句＋大綱 1 份）額外獎勵",
  },
];

export interface BadgeStatus {
  id: string;
  emoji: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unlocked: boolean;
}

export function computeBadges(params: {
  progress: UserProgress;
  answeredVocabCount: number;
  goldSentences: GoldSentenceItem[];
  outlines: OutlineDraft[];
  essays: EssayRecord[];
  typos: TypoBankItem[];
}): BadgeStatus[] {
  const { progress, answeredVocabCount, goldSentences, outlines, essays, typos } =
    params;
  const m = progress.daily_missions_completed;
  const todayDone = m
    ? [m.vocab, m.rhetoric, m.outline].filter(Boolean).length
    : 0;
  const masteredTypos = typos.filter((t) => t.is_mastered).length;

  return [
    {
      id: "daily-champ",
      emoji: "🌟",
      title: "今日作文小狀元",
      description: "同日完成詞彙升級（3題）、修辭積木（1句）、審題大綱（1份）",
      current: todayDone,
      target: 3,
      unlocked: todayDone >= 3,
    },
    {
      id: "vocab-master",
      emoji: "⚡",
      title: "詞彙升級達人",
      description: "累計答啱 6 題詞彙升級挑戰",
      current: Math.min(6, answeredVocabCount),
      target: 6,
      unlocked: answeredVocabCount >= 6,
    },
    {
      id: "gold-collector",
      emoji: "🧱",
      title: "金句建築師",
      description: "「我的金句庫」收集滿 6 句靚句",
      current: Math.min(6, goldSentences.length),
      target: 6,
      unlocked: goldSentences.length >= 6,
    },
    {
      id: "outline-pro",
      emoji: "📋",
      title: "防離題審題高手",
      description: "完成 2 份四格審題大綱",
      current: Math.min(2, outlines.length),
      target: 2,
      unlocked: outlines.length >= 2,
    },
    {
      id: "essay-warrior",
      emoji: "📸",
      title: "紅筆特訓戰士",
      description: "完成至少 1 篇作文批改",
      current: Math.min(1, essays.length),
      target: 1,
      unlocked: essays.length >= 1,
    },
    {
      id: "typo-hunter",
      emoji: "🚨",
      title: "錯字終結者",
      description: "喺錯字通緝令掌握 3 個錯別字",
      current: Math.min(3, masteredTypos),
      target: 3,
      unlocked: masteredTypos >= 3,
    },
    {
      id: "streak-star",
      emoji: "🔥",
      title: "勤學打卡星",
      description: "連續 3 天完成特訓打卡",
      current: Math.min(3, progress.streak_days),
      target: 3,
      unlocked: progress.streak_days >= 3,
    },
  ];
}

/**
 * 將常見異體字「着」統一為香港標準繁體「著」（例：佇立著、看著、瀰漫著）
 */
export function normalizeHkChinese(text: string): string {
  if (!text) return text;
  return text.replace(/着/g, "著");
}

/**
 * 將來源網址轉為真實可讀出處名稱，避免只顯示「參考來源 1」
 */
export function formatSourceLabel(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("edb.gov.hk")) {
      if (u.pathname.includes("primary")) {
        return "香港教育局・小學中國語文教學資源";
      }
      return "香港教育局・中國語文教育課程";
    }
    if (host.includes("hkedcity.net")) {
      return "香港教育城・中文寫作資源";
    }
    if (host.includes("chiculture.org.hk")) {
      return "燦爛的中國文明・中文學習庫";
    }
    if (host.includes("cuhk.edu.hk")) {
      return "香港中文大學・粵語與中文教學資源";
    }
    if (host.includes("hkeaa.edu.hk")) {
      return "香港考試及評核局（HKEAA）";
    }
    if (host.includes("hk01.com")) {
      return "香港 01・親子教育專欄";
    }
    if (host.includes("ohpama.com")) {
      return "Oh! 爸媽・呈分試中文攻略";
    }
    if (host.includes("topick.hket.com")) {
      return "香港經濟日報 TOPick・學習專區";
    }
    return host;
  } catch {
    return url;
  }
}
