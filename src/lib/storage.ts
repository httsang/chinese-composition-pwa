"use client";

import {
  INITIAL_CACHED_MATERIALS,
  INITIAL_GOLD_SENTENCES,
  INITIAL_SKILLS,
  INITIAL_TYPO_BANK,
} from "@/lib/seed-data";
import type {
  DetectedTypo,
  EssayRecord,
  ExportPayload,
  GoldSentenceItem,
  LearnedSkill,
  OutlineDraft,
  RhetoricTemplate,
  SkillCategory,
  TypoBankItem,
  UserProgress,
  VocabChallenge,
  VocabLevel,
  WebMaterialCacheItem,
} from "@/types/composition";

const STORAGE_KEYS = {
  progress: "cc_pwa_user_progress_v1",
  skills: "cc_pwa_learned_skills_v1",
  essays: "cc_pwa_essay_records_v1",
  typos: "cc_pwa_typo_bank_v1",
  gold: "cc_pwa_gold_sentences_v1",
  outlines: "cc_pwa_outline_drafts_v1",
  materials: "cc_pwa_cached_materials_v1",
  vocabLevel: "cc_pwa_vocab_level_v1",
  answeredVocab: "cc_pwa_answered_vocab_v1",
  aiVocab: "cc_pwa_ai_vocab_v1",
  aiRhetoric: "cc_pwa_ai_rhetoric_v1",
};

export const STORE_UPDATED_EVENT = "cc-pwa-store-updated";

function notifyStoreUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_UPDATED_EVENT));
  }
}

export function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notifyStoreUpdate();
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getDefaultProgress(): UserProgress {
  const today = getTodayStr();
  return {
    id: "local-student-1",
    student_name: process.env.NEXT_PUBLIC_DEFAULT_STUDENT_NAME || "子柔",
    streak_days: 1,
    total_xp: 120,
    last_active_date: today,
    updated_at: new Date().toISOString(),
    daily_missions_completed: {
      date: today,
      vocab: false,
      rhetoric: false,
      outline: false,
    },
  };
}

export function loadUserProgress(): UserProgress {
  const p = readJson<UserProgress>(STORAGE_KEYS.progress, getDefaultProgress());
  const today = getTodayStr();
  if (!p.daily_missions_completed || p.daily_missions_completed.date !== today) {
    return {
      ...p,
      daily_missions_completed: {
        date: today,
        vocab: false,
        rhetoric: false,
        outline: false,
      },
    };
  }
  return p;
}

export function saveUserProgress(progress: UserProgress): UserProgress {
  const updated: UserProgress = {
    ...progress,
    updated_at: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.progress, updated);
  void syncToServer({ progress: updated });
  return updated;
}

export function addXpAndTouchStreak(
  xpDelta: number,
  missionKey?: "vocab" | "rhetoric" | "outline"
): UserProgress {
  const current = loadUserProgress();
  const today = getTodayStr();

  let streakDays = current.streak_days;
  if (current.last_active_date !== today) {
    const prev = new Date(current.last_active_date);
    const now = new Date(today);
    const diffDays = Math.round((now.getTime() - prev.getTime()) / 86400000);
    streakDays = diffDays === 1 ? current.streak_days + 1 : Math.max(1, current.streak_days);
  }

  const missions =
    current.daily_missions_completed && current.daily_missions_completed.date === today
      ? { ...current.daily_missions_completed }
      : { date: today, vocab: false, rhetoric: false, outline: false };

  const wasAllDone = missions.vocab && missions.rhetoric && missions.outline;
  if (missionKey) {
    missions[missionKey] = true;
  }
  const isNowAllDone = missions.vocab && missions.rhetoric && missions.outline;
  const dailyBonus = !wasAllDone && isNowAllDone ? 50 : 0;

  const updated: UserProgress = {
    ...current,
    total_xp: current.total_xp + xpDelta + dailyBonus,
    streak_days: streakDays,
    last_active_date: today,
    daily_missions_completed: missions,
    updated_at: new Date().toISOString(),
  };

  writeJson(STORAGE_KEYS.progress, updated);
  void syncToServer({ progress: updated });
  return updated;
}

export function loadLearnedSkills(): LearnedSkill[] {
  return readJson<LearnedSkill[]>(STORAGE_KEYS.skills, INITIAL_SKILLS);
}

export function recordSkillPractice(params: {
  category: SkillCategory;
  skill_name: string;
  example_sentence?: string;
}): LearnedSkill[] {
  const skills = loadLearnedSkills();
  const idx = skills.findIndex(
    (s) => s.category === params.category && s.skill_name === params.skill_name
  );

  const now = new Date().toISOString();
  let updatedSkill: LearnedSkill;

  if (idx >= 0) {
    const existing = skills[idx];
    const nextCount = existing.practice_count + 1;
    const nextLevel = Math.min(5, Math.max(existing.mastery_level, Math.ceil(nextCount / 2)));
    updatedSkill = {
      ...existing,
      practice_count: nextCount,
      mastery_level: nextLevel,
      best_example_sentence: params.example_sentence || existing.best_example_sentence,
      last_reviewed_at: now,
    };
    skills[idx] = updatedSkill;
  } else {
    updatedSkill = {
      id: `sk-${Date.now()}`,
      category: params.category,
      skill_name: params.skill_name,
      mastery_level: 1,
      practice_count: 1,
      best_example_sentence: params.example_sentence || "",
      last_reviewed_at: now,
    };
    skills.unshift(updatedSkill);
  }

  writeJson(STORAGE_KEYS.skills, skills);
  void syncToServer({ skill: updatedSkill });
  return skills;
}

export function loadEssayRecords(): EssayRecord[] {
  return readJson<EssayRecord[]>(STORAGE_KEYS.essays, []);
}

export function saveEssayRecord(record: EssayRecord): EssayRecord[] {
  const existing = loadEssayRecords();
  const filtered = existing.filter((r) => r.id !== record.id);
  const next = [record, ...filtered];
  writeJson(STORAGE_KEYS.essays, next);
  return next;
}

export function loadTypoBank(): TypoBankItem[] {
  return readJson<TypoBankItem[]>(STORAGE_KEYS.typos, INITIAL_TYPO_BANK);
}

export function addTyposToBank(typos: DetectedTypo[]): TypoBankItem[] {
  if (!typos.length) return loadTypoBank();
  const bank = loadTypoBank();
  const now = new Date().toISOString();

  for (const t of typos) {
    const exists = bank.some(
      (b) =>
        b.wrong_char === t.wrong_char &&
        b.correct_char === t.correct_char &&
        b.context_phrase === t.context_phrase
    );
    if (!exists && t.wrong_char && t.correct_char) {
      const item: TypoBankItem = {
        id: `tb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        wrong_char: t.wrong_char,
        correct_char: t.correct_char,
        context_phrase: t.context_phrase || `寫成「${t.wrong_char}」應為「${t.correct_char}」`,
        correct_streak: 0,
        is_mastered: false,
        created_at: now,
      };
      bank.unshift(item);
      void syncToServer({ typo: item });
    }
  }

  writeJson(STORAGE_KEYS.typos, bank);
  return bank;
}

export function recordTypoReviewResult(
  typoId: string,
  isCorrect: boolean
): TypoBankItem[] {
  const bank = loadTypoBank();
  const updated = bank.map((item) => {
    if (item.id !== typoId) return item;
    const nextStreak = isCorrect ? item.correct_streak + 1 : 0;
    const nextItem: TypoBankItem = {
      ...item,
      correct_streak: nextStreak,
      is_mastered: nextStreak >= 3 ? true : item.is_mastered && isCorrect,
    };
    void syncToServer({ typo: nextItem });
    return nextItem;
  });
  writeJson(STORAGE_KEYS.typos, updated);
  return updated;
}

export function loadGoldSentences(): GoldSentenceItem[] {
  return readJson<GoldSentenceItem[]>(STORAGE_KEYS.gold, INITIAL_GOLD_SENTENCES);
}

export function addGoldSentence(
  item: Omit<GoldSentenceItem, "id" | "created_at">
): GoldSentenceItem[] {
  const list = loadGoldSentences();
  const next: GoldSentenceItem = {
    ...item,
    id: `gs-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  const updated = [next, ...list];
  writeJson(STORAGE_KEYS.gold, updated);
  return updated;
}

export function loadOutlineDrafts(): OutlineDraft[] {
  return readJson<OutlineDraft[]>(STORAGE_KEYS.outlines, []);
}

export function saveOutlineDraft(
  draft: Omit<OutlineDraft, "id" | "created_at">
): OutlineDraft[] {
  const list = loadOutlineDrafts();
  const next: OutlineDraft = {
    ...draft,
    id: `od-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  const updated = [next, ...list];
  writeJson(STORAGE_KEYS.outlines, updated);
  return updated;
}

export function loadLocalCachedMaterials(): WebMaterialCacheItem[] {
  return readJson<WebMaterialCacheItem[]>(
    STORAGE_KEYS.materials,
    INITIAL_CACHED_MATERIALS
  );
}

export function saveLocalCachedMaterials(items: WebMaterialCacheItem[]) {
  writeJson(STORAGE_KEYS.materials, items);
}

export function loadVocabLevel(): VocabLevel {
  return readJson<VocabLevel>(STORAGE_KEYS.vocabLevel, "basic");
}

export function saveVocabLevel(level: VocabLevel) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.vocabLevel, JSON.stringify(level));
  } catch {
    // ignore
  }
}

export function loadAnsweredVocabIds(): Record<string, string> {
  // maps challengeId -> YYYY-MM-DD last answered
  return readJson<Record<string, string>>(STORAGE_KEYS.answeredVocab, {});
}

export function markVocabAnswered(challengeId: string): Record<string, string> {
  const map = loadAnsweredVocabIds();
  const next = { ...map, [challengeId]: getTodayStr() };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.answeredVocab, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadAiVocabChallenges(): VocabChallenge[] {
  return readJson<VocabChallenge[]>(STORAGE_KEYS.aiVocab, []);
}

export function appendAiVocabChallenges(items: VocabChallenge[]): VocabChallenge[] {
  const existing = loadAiVocabChallenges();
  const existingIds = new Set(existing.map((i) => i.id));
  const merged = [...items.filter((i) => !existingIds.has(i.id)), ...existing].slice(
    0,
    60
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.aiVocab, JSON.stringify(merged));
    } catch {
      // ignore
    }
  }
  return merged;
}

export function loadAiRhetoricTemplates(): RhetoricTemplate[] {
  return readJson<RhetoricTemplate[]>(STORAGE_KEYS.aiRhetoric, []);
}

export function appendAiRhetoricTemplates(
  items: RhetoricTemplate[]
): RhetoricTemplate[] {
  const existing = loadAiRhetoricTemplates();
  const existingIds = new Set(existing.map((i) => i.id));
  const merged = [...items.filter((i) => !existingIds.has(i.id)), ...existing].slice(
    0,
    60
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.aiRhetoric, JSON.stringify(merged));
    } catch {
      // ignore
    }
  }
  return merged;
}

export function buildClientExportPayload(singleEssayId?: string): ExportPayload {
  const progress = loadUserProgress();
  const skills = loadLearnedSkills();
  const typos = loadTypoBank();
  const essays = loadEssayRecords();
  const materials = loadLocalCachedMaterials();

  const selectedEssays = singleEssayId
    ? essays.filter((e) => e.id === singleEssayId)
    : essays;

  return {
    export_metadata: {
      app_name: "香港高小呈分試中文作文特訓 PWA",
      exported_at: new Date().toISOString(),
      student_name: progress.student_name || "子柔",
      schema_version: "1.0",
    },
    summary_stats: {
      streak_days: progress.streak_days,
      total_xp: progress.total_xp,
      total_essays_analyzed: essays.length,
      mastered_typos_count: typos.filter((t) => t.is_mastered).length,
      cached_web_materials_count: materials.length,
    },
    learned_skills: skills.map((s) => ({
      category: s.category,
      skill_name: s.skill_name,
      mastery_level: s.mastery_level,
      practice_count: s.practice_count,
      best_example_sentence: s.best_example_sentence,
      last_reviewed_at: s.last_reviewed_at,
    })),
    typo_bank: typos.map((t) => ({
      wrong_char: t.wrong_char,
      correct_char: t.correct_char,
      context_phrase: t.context_phrase,
      correct_streak: t.correct_streak,
      is_mastered: t.is_mastered,
    })),
    essay_records: selectedEssays.map((e) => ({
      id: e.id,
      title: e.title,
      created_at: e.created_at,
      total_score: e.total_score,
      score_breakdown: e.score_breakdown,
      transcribed_text: e.transcribed_text,
      strengths: e.strengths,
      improvements: e.improvements,
      sentence_upgrades: e.sentence_upgrades,
    })),
  };
}

export function downloadJsonFile(payload: ExportPayload, filename?: string) {
  if (typeof window === "undefined") return;
  const dateStr = getTodayStr();
  const name = filename || `chinese_essay_records_${dateStr}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function syncToServer(body: {
  progress?: UserProgress;
  skill?: LearnedSkill;
  typo?: TypoBankItem;
}) {
  try {
    await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // Offline or Supabase not configured: local storage remains source of truth
  }
}

export async function hydrateFromSupabase(): Promise<{
  synced: boolean;
}> {
  try {
    const res = await fetch("/api/sync", { method: "GET" });
    if (!res.ok) return { synced: false };
    const data = await res.json();
    if (!data?.supabaseConnected) return { synced: false };

    if (data.progress) {
      writeJson(STORAGE_KEYS.progress, {
        ...loadUserProgress(),
        ...data.progress,
      });
    }
    if (Array.isArray(data.skills) && data.skills.length > 0) {
      writeJson(STORAGE_KEYS.skills, data.skills);
    }
    if (Array.isArray(data.essays) && data.essays.length > 0) {
      writeJson(STORAGE_KEYS.essays, data.essays);
    }
    if (Array.isArray(data.typos) && data.typos.length > 0) {
      writeJson(STORAGE_KEYS.typos, data.typos);
    }
    if (Array.isArray(data.materials) && data.materials.length > 0) {
      writeJson(STORAGE_KEYS.materials, data.materials);
    }
    return { synced: true };
  } catch {
    return { synced: false };
  }
}
