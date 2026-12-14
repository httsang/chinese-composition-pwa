export type SkillCategory = "詞彙升級" | "修辭手法" | "描寫手法" | "結構佈局";

export type MaterialCategory =
  | "呈分試真題"
  | "好詞好句"
  | "範文結構"
  | "實用文格式";

export type SceneCategory =
  | "校園生活"
  | "家庭親情"
  | "戶外活動"
  | "挫折成長";

export type EssayGenre = "記敘文" | "描寫文" | "實用文";

export interface UserProgress {
  id: string;
  student_name: string;
  streak_days: number;
  total_xp: number;
  last_active_date: string; // YYYY-MM-DD
  updated_at: string;
  daily_missions_completed?: {
    date: string;
    vocab: boolean;
    rhetoric: boolean;
    outline: boolean;
  };
}

export interface LearnedSkill {
  id: string;
  category: SkillCategory;
  skill_name: string;
  mastery_level: number; // 1-5
  practice_count: number;
  best_example_sentence: string;
  last_reviewed_at: string;
  formula?: string; // 白話口訣
  model_example?: string; // 高分示範
}

export interface ScoreBreakdown {
  content: number; // max 40
  expression: number; // max 30
  structure: number; // max 20
  punctuation: number; // max 10
}

export interface SentenceUpgrade {
  original: string;
  upgraded: string;
  technique: string;
}

export interface DetectedTypo {
  wrong_char: string;
  correct_char: string;
  context_phrase: string;
  explanation?: string;
}

export interface EssayRecord {
  id: string;
  title: string;
  image_urls: string[];
  transcribed_text: string;
  total_score: number;
  score_breakdown: ScoreBreakdown;
  strengths: string[];
  improvements: string[];
  sentence_upgrades: SentenceUpgrade[];
  typos?: DetectedTypo[];
  teacher_comment?: string;
  is_demo?: boolean;
  created_at: string;
}

export interface TypoBankItem {
  id: string;
  wrong_char: string;
  correct_char: string;
  context_phrase: string;
  correct_streak: number;
  is_mastered: boolean;
  created_at: string;
}

export interface StructuredMaterialContent {
  title: string;
  grade_level: string;
  summary: string;
  prompt_question?: string;
  outline_tips: string[];
  advanced_vocab: string[];
  sample_sentences: string[];
  key_points: string[];
}

export interface WebMaterialCacheItem {
  id: string;
  topic_hash: string;
  category: MaterialCategory;
  search_query: string;
  structured_content: StructuredMaterialContent;
  source_urls: string[];
  usage_count: number;
  created_at: string;
}

export interface GoldSentenceItem {
  id: string;
  scene: SceneCategory;
  sentence: string;
  technique: string;
  vocab_highlights: string[];
  source: "修辭積木" | "精選範句" | "AI升級";
  created_at: string;
}

export type VocabLevel = "basic" | "standard" | "advanced";

export interface VocabChallenge {
  id: string;
  level: VocabLevel;
  banned_word: "有" | "看" | "聽" | "好" | "很";
  plain_sentence: string;
  highlight_segment: string;
  scene: SceneCategory;
  cards: {
    id: string;
    low_word: string;
    high_word: string;
    meaning: string;
    upgraded_sentence: string;
    is_best: boolean;
    bonus_xp: number;
  }[];
}

export interface RhetoricTemplate {
  id: string;
  name: "明喻" | "擬人" | "排比" | "反問" | "設問" | "疊字";
  topic_tag: string;
  formula: string;
  tip: string;
  scene: SceneCategory;
  template_parts: string[]; // length = blanks.length + 1
  blanks: {
    label: string;
    placeholder: string;
    suggestions: string[];
  }[];
  model_sentence: string;
}

export interface OutlinePrompt {
  id: string;
  genre: EssayGenre;
  title: string;
  requirement: string;
  scene: SceneCategory;
  hints: {
    head: string; // 鳳頭
    body1: string; // 豬肚一（起因）
    body2: string; // 豬肚二（波折/五感細節）
    tail: string; // 豹尾（道理/感情昇華）
  };
  bonus_words: string[];
}

export interface OutlineDraft {
  id: string;
  prompt_id: string;
  title: string;
  genre: EssayGenre;
  head: string;
  body1: string;
  body2: string;
  tail: string;
  seconds_used: number;
  created_at: string;
}

// 嚴格對應 export-json.json 格式
export interface ExportPayload {
  export_metadata: {
    app_name: string;
    exported_at: string;
    student_name: string;
    schema_version: string;
  };
  summary_stats: {
    streak_days: number;
    total_xp: number;
    total_essays_analyzed: number;
    mastered_typos_count: number;
    cached_web_materials_count: number;
  };
  learned_skills: Array<{
    category: string;
    skill_name: string;
    mastery_level: number;
    practice_count: number;
    best_example_sentence: string;
    last_reviewed_at: string;
  }>;
  typo_bank: Array<{
    wrong_char: string;
    correct_char: string;
    context_phrase: string;
    correct_streak: number;
    is_mastered: boolean;
  }>;
  essay_records: Array<{
    id: string;
    title: string;
    created_at: string;
    total_score: number;
    score_breakdown: ScoreBreakdown;
    transcribed_text: string;
    strengths: string[];
    improvements: string[];
    sentence_upgrades: SentenceUpgrade[];
  }>;
}
