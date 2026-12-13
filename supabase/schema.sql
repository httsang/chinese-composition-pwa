-- 香港高小呈分試「中文作文闖關特訓」PWA — Supabase PostgreSQL Schema
-- 請於 Supabase SQL Editor 執行本腳本

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. 學生學習進度與統計
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_name TEXT DEFAULT '子柔',
  streak_days INT DEFAULT 0,
  total_xp INT DEFAULT 0,
  last_active_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 學過的技巧與掌握度記錄
CREATE TABLE IF NOT EXISTS learned_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL, -- '詞彙升級' | '修辭手法' | '描寫手法' | '結構佈局'
  skill_name TEXT NOT NULL,
  mastery_level INT DEFAULT 1, -- 1 to 5 星
  practice_count INT DEFAULT 0,
  best_example_sentence TEXT,
  last_reviewed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_learned_skills_unique
  ON learned_skills (category, skill_name);

-- 3. 手寫作文分析與歷史記錄
CREATE TABLE IF NOT EXISTS essay_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  image_urls TEXT[],
  transcribed_text TEXT,
  total_score INT,
  score_breakdown JSONB, -- { content: 30, expression: 22, structure: 15, punctuation: 8 }
  strengths TEXT[],
  improvements TEXT[],
  sentence_upgrades JSONB, -- [{ original: "...", upgraded: "...", technique: "..." }]
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_essay_records_created_at
  ON essay_records (created_at DESC);

-- 4. 個人錯別字通緝庫
CREATE TABLE IF NOT EXISTS typo_bank (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wrong_char TEXT NOT NULL,
  correct_char TEXT NOT NULL,
  context_phrase TEXT NOT NULL,
  correct_streak INT DEFAULT 0,
  is_mastered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_typo_bank_unique
  ON typo_bank (wrong_char, correct_char, context_phrase);

-- 5. 網上搜集資料快取庫（避免重複搜尋）
CREATE TABLE IF NOT EXISTS web_material_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_hash TEXT UNIQUE NOT NULL, -- 主題與關鍵字的標準化唯一標識 (如: 'p5_narrative_unforgettable')
  category TEXT NOT NULL, -- '呈分試真題' | '好詞好句' | '範文結構' | '實用文格式'
  search_query TEXT NOT NULL,
  structured_content JSONB NOT NULL, -- 清洗後的題目、大綱提示、高分詞彙與來源 URL
  source_urls TEXT[],
  usage_count INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_web_material_cache_category
  ON web_material_cache (category, created_at DESC);

-- 6. 簡易家庭權限 RLS（方便單一家庭跨裝置 iPad/手機/Mac 同步）
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE learned_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE essay_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE typo_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE web_material_cache ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'family_access_user_progress') THEN
    CREATE POLICY family_access_user_progress ON user_progress FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'family_access_learned_skills') THEN
    CREATE POLICY family_access_learned_skills ON learned_skills FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'family_access_essay_records') THEN
    CREATE POLICY family_access_essay_records ON essay_records FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'family_access_typo_bank') THEN
    CREATE POLICY family_access_typo_bank ON typo_bank FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'family_access_web_material_cache') THEN
    CREATE POLICY family_access_web_material_cache ON web_material_cache FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 7. Supabase Storage Bucket（存放手寫作文原圖）
INSERT INTO storage.buckets (id, name, public)
VALUES ('essay-images', 'essay-images', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'public_read_essay_images'
  ) THEN
    CREATE POLICY public_read_essay_images ON storage.objects
      FOR SELECT USING (bucket_id = 'essay-images');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'public_insert_essay_images'
  ) THEN
    CREATE POLICY public_insert_essay_images ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'essay-images');
  END IF;
END $$;
