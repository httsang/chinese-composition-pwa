# PROJECT_SPEC.md — 香港高小呈分試「中文作文闖關特訓」PWA (Vibe Coding 規格書)

## 1. 專案願景與核心目標
打造一個專為香港小五、小六學生（應對呈分試）設計的**遊戲化中文作文特訓 PWA**。透過短時高頻（每日 10 分鐘）、高對比視覺、微動畫回饋及多模態 AI 批改，解決「詞彙貧乏、流水帳、有景無情、錯別字多」四大痛點。支援手寫作文分析下載、技巧複習、**智能題庫與素材快取（不重複搜尋）**，以及**全量記錄一鍵匯出 JSON**，並完美適配 iPad 與手機出街跨裝置使用。

---

## 2. 技術棧與基礎設施架構
- **前端框架:** Next.js 14+ (App Router) + TypeScript + Tailwind CSS
- **動畫與遊戲感:** Framer Motion（卡牌翻轉、連擊 Combo、答對灑花、進度條流暢過渡）+ `canvas-confetti`
- **PWA 與離線支援:** `next-pwa`（完整配置 `manifest.json`、Apple Touch Icons、Service Worker 緩存靜態與已快取詞庫，確保出街斷網亦可複習）
- **後端與資料庫:** Supabase (PostgreSQL + Supabase Storage 存放手寫作文原圖 + RLS 簡易家庭權限，實現 iPad、手機、Mac 跨裝置實時同步)
- **多模態 AI 與搜尋引擎:** Next.js API Routes 串接 Gemini API（啟用 Google Search Grounding 搜集香港呈分試真題與範文素材），並強制寫入 Supabase 快取表以實現「搜一次、永久複用」
- **報告與數據匯出:** `jspdf` + `html2canvas`（匯出 A4 PDF 批改報告）+ 原生 Blob 下載器（一鍵匯出完整結構化 JSON 備份/分析檔）
- **部署環境:** Docker 容器化本地開發測試，透過 Cloudflare Workers/Pages 或 Cloudflare Tunnel 對外安全存取。

---

## 3. UI/UX 設計規範（專為 iPad / 手機出街優化）
- **響應式設計 (Mobile-First & Tablet-Ready):**
  - 手機端（出街碎片時間）：單手拇指友善操作，底部固定導航列（4 個主分頁），大按鈕（最小點擊區 `48px x 48px`）。
  - iPad 端（居家寫作批改）：雙欄分屏視圖（左側顯示手寫原圖/輸入框，右側實時顯示 AI 逐句紅筆批改與 A 級示範）。
- **視覺風格:**
  - **高對比、無雜訊、遊戲闖關風：** 淺米白護眼底色 (`#FAF9F6`) 配搭高對比卡片。
  - **語意色彩編碼：**
    - 低階口語/需改進詞彙：柔和灰/警示橙 (`#F59E0B`)
    - 高分升級詞彙/修辭亮點：翡翠綠 (`#10B981`)
    - 錯別字警告：珊瑚紅 (`#EF4444`)
- **微動畫設計 (Framer Motion):**
  - 詞彙卡牌 3D 翻轉效果（正面低階詞 $\rightarrow$ 背面高級詞＋例句）。
  - 答對題目觸發「連擊 Combo +1」彈跳動畫與輕微震動回饋 (Haptic feedback)。
  - 完成每日任務觸發星章解鎖動畫。

---

## 4. 核心功能模組規格

### 模組 A：闖關訓練室（每日 10 分鐘微練習）
1. **詞彙升級工廠（禁詞挑戰）：**
   - 系統提供平淡原句，標紅禁用詞（`有、看、聽、好、很`）。
   - 提供 3 張動態卡牌（如：`佇立`、`此起彼落`、`震耳欲聾`、`映入眼簾`），點選或拖拉組合升級句子，即時獲得「文采值」動畫加分。
2. **修辭積木工坊（句式填空）：**
   - 內置呈分試 6 大必考修辭模板：**明喻、擬人、排比、反問、設問、疊字**。
   - 採用「完形填空積木」設計，填入關鍵詞即可合成高分靚句，並自動存入「我的金句庫」。
3. **5 分鐘審題大綱機（防離題／有景無情）：**
   - 隨機抽取呈分試真題（記敘、描寫、實用文），啟動 5 分鐘計時器。
   - 強制填寫四格結構：**① 鳳頭 $\rightarrow$ ② 豬肚一（起因） $\rightarrow$ ③ 豬肚二（波折/五感細節） $\rightarrow$ ④ 豹尾（道理/感情昇華）**。

### 模組 B：手寫作文拍照批改與報告下載（多模態 AI）
1. **多渠道輸入：** 支援手機/iPad 直接調用相機拍攝原稿紙手寫作文（支援多頁上傳），或直接輸入文字。
2. **AI 呈分試老師精準批改（輸出嚴格 JSON）：**
   - **OCR 繁體文字轉錄：** 準確辨識手寫字。
   - **四維度評分（總分 100）：** 內容 (40)、表達 (30)、結構 (20)、字體標點 (10)。
   - **錯別字通緝：** 自動抓取同音別字（如：`到/倒`、`藍/監`、`其/奇`），自動寫入數據庫 `typo_bank` 表。
   - **高對比「B 級 $\rightarrow$ A 級段落升級對照」：** 抽取文中較平淡的 1–2 段，展示如何加入五感描寫、連接詞與修辭。
3. **一鍵下載分析報告：**
   - 提供「下載完整批改報告 (PDF / 圖片)」按鈕，包含原圖縮略圖、各項得分進度條、錯別字紅筆清單、A 級改寫對照表。

### 模組 C：技巧圖鑑與智能複習系統（出街溫習神器）
1. **技巧掌握度圖鑑（Skill Tree）：**
   - 記錄各個寫作手法的練習次數與熟練度星級，點擊可查看「白話口訣 ＋ 高分示範 ＋ 自己寫過的靚句」。
2. **錯字通緝令（Spaced Repetition 間隔複習）：**
   - 收集所有歷史作文抓出的錯別字，支援「1 分鐘快問快答」小遊戲，連對 3 次標記為「已掌握」。
3. **個人金句與好詞庫：**
   - 按場景分類（校園生活、家庭親情、戶外活動、挫折成長），支援離線瀏覽與粵語/普通話語音朗讀。

### 模組 D：智能資料快取中心 & 全量 JSON 數據匯出（核心新增）
1. **網上搜集資料「先查庫、後搜尋」去重機制 (`/api/fetch-materials`):**
   - 當系統需要補充香港小五/小六呈分試作文題目、佳句素材或範文結構時，**必須先查詢 Supabase `web_material_cache` 表**（比對主題分類、關鍵字及 `topic_hash`）。
   - **命中快取 (Cache Hit):** 直接從資料庫讀取現有資料，**嚴禁重複調用外部搜尋 API**，實現毫秒級載入及零額外 Token 消耗。
   - **未命中快取 (Cache Miss):** 才調用 Gemini + Google Search 搜集最新香港呈分試資料，結構化清洗後永久存入 `web_material_cache` 表供日後無限次複用。
   - UI 提供「已收錄素材庫」分頁，顯示目前已快取的題庫與素材數量，支援離線查看。
2. **過往記錄一鍵匯出 JSON (`/api/export-json`):**
   - 在「設定 / 學習檔案」頁面提供**「匯出完整學習記錄 (JSON)」**及**「匯出單篇作文分析 (JSON)」**按鈕。
   - 匯出檔案命名格式：`chinese_essay_records_YYYY-MM-DD.json`。
   - 匯出的 JSON 結構清晰標準化，包含完整時間戳記，方便家長存檔、用 Python/AI 做長期弱點分析，或遷移至其他系統。

---

## 5. Supabase 資料庫 Schema 設計

```sql
-- 1. 學生學習進度與統計
CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_name TEXT DEFAULT '子柔',
  streak_days INT DEFAULT 0,
  total_xp INT DEFAULT 0,
  last_active_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 學過的技巧與掌握度記錄
CREATE TABLE learned_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL, -- '詞彙升級' | '修辭手法' | '描寫手法' | '結構佈局'
  skill_name TEXT NOT NULL,
  mastery_level INT DEFAULT 1, -- 1 to 5 星
  practice_count INT DEFAULT 0,
  best_example_sentence TEXT,
  last_reviewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 手寫作文分析與歷史記錄
CREATE TABLE essay_records (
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

-- 4. 個人錯別字通緝庫
CREATE TABLE typo_bank (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  wrong_char TEXT NOT NULL,
  correct_char TEXT NOT NULL,
  context_phrase TEXT NOT NULL,
  correct_streak INT DEFAULT 0,
  is_mastered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 網上搜集資料快取庫（避免重複搜尋）
CREATE TABLE web_material_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_hash TEXT UNIQUE NOT NULL, -- 主題與關鍵字的標準化唯一標識 (如: 'p5_narrative_unforgettable')
  category TEXT NOT NULL, -- '呈分試真題' | '好詞好句' | '範文結構' | '實用文格式'
  search_query TEXT NOT NULL,
  structured_content JSONB NOT NULL, -- 清洗後的題目、大綱提示、高分詞彙與來源 URL
  source_urls TEXT[],
  usage_count INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);