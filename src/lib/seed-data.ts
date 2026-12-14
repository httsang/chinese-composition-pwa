import type {
  GoldSentenceItem,
  LearnedSkill,
  OutlinePrompt,
  TypoBankItem,
  WebMaterialCacheItem,
} from "@/types/composition";

export { VOCAB_CHALLENGES, VOCAB_LEVEL_META } from "@/lib/vocab-bank";
export { RHETORIC_TEMPLATES } from "@/lib/rhetoric-bank";

export const OUTLINE_PROMPTS: OutlinePrompt[] = [
  {
    id: "op-1",
    genre: "記敘文",
    title: "一次難忘的失敗經歷",
    requirement:
      "記述一次你全力以赴卻未能成功的經歷，寫出過程中的心理變化及從中領悟的道理（不少於 350 字）。",
    scene: "挫折成長",
    hints: {
      head: "用「設問」或「倒敘」開頭：望著抽屜裡那張摺皺的參賽證，往事湧上心頭…",
      body1: "交代比賽背景（例如校際朗誦或接力賽）及賽前刻苦練習、滿懷信心的期待。",
      body2: "重點描寫失誤瞬間的「五感與心理」：手心冒汗、心跳如擂鼓、腦袋一片空白、失落如墜冰窖。",
      tail: "家人／老師一句話點醒自己，昇華道理：「失敗並不可怕，它是最嚴格卻最誠實的老師。」",
    },
    bonus_words: ["滿懷信心", "如雷貫耳", "心如鹿撞", "百感交集", "屢敗屢戰", "豁然開朗"],
  },
  {
    id: "op-2",
    genre: "描寫文",
    title: "校園裡最美的風景",
    requirement: "運用「步移法」或「定點描寫」，結合多感官描寫校園景象，並做到「借景抒情」。",
    scene: "校園生活",
    hints: {
      head: "點題破題：有人愛維港璀璨夜景，我卻獨愛陪伴我六年的校園晨光。",
      body1: "第一個地點（校門與花圃）：視覺＋嗅覺（朝陽、紫荊花、微風擬人）。",
      body2: "第二個地點（小息操場 vs 課室走廊）：動靜對比，加入人物畫面（老師耐心指導的背影）。",
      tail: "由景入情、反問昇華：「原來最美的風景不單是紅花綠葉，更是師生間真摯的情誼！」",
    },
    bonus_words: ["映入眼簾", "生機勃勃", "此起彼落", "一絲不苟", "絡繹不絕", "念念不忘"],
  },
  {
    id: "op-3",
    genre: "記敘文",
    title: "那一刻，我長大了",
    requirement: "透過一件生活小事，突出你在「那一刻」懂得體諒家人或承擔責任的成長轉變。",
    scene: "家庭親情",
    hints: {
      head: "比喻開頭：成長彷彿一場無聲的細雨，而在那個病榻旁的晚上，我真切聽見了它落下的聲音。",
      body1: "交代平日自己總依賴媽媽照顧，卻在某個風雨夜發現媽媽發燒疲憊。",
      body2: "細節描寫自己第一次笨拙煮粥／遞熱毛巾（觸覺燙手、嗅覺米香、見媽媽眼角泛淚）。",
      tail: "點明中心：懂得換位思考與主動分擔，正是真正長大的印記。",
    },
    bonus_words: ["無微不至", "手忙腳亂", "熱氣騰騰", "眼眶濕潤", "百般滋味", "銘記於心"],
  },
  {
    id: "op-4",
    genre: "實用文",
    title: "給校長的建議書：美化校園閱讀角",
    requirement: "以高小學生身份致函校長，就增設或改善校園閱讀角提出兩項具體建議，注意書信格式與得體語氣。",
    scene: "校園生活",
    hints: {
      head: "【稱謂＋開篇】敬愛的陳校長：先肯定學校重視閱讀，簡明交代寫信目的（美化閱讀角）。",
      body1: "【建議一】環境改善：添置柔和坐墊與植物，並舉出具體好處（提升專注力與舒適度）。",
      body2: "【建議二】互動活動：設立「高小好書漂流箱」與每月推薦牆，鼓勵同學交流寫作靈感。",
      tail: "【結尾＋祝頌語＋署名日期】懇請校長考慮建議；敬祝 教安；學生 某某謹上 ＋ 日期。",
    },
    bonus_words: ["素聞", "獲益良多", "拋磚引玉", "濃郁書香", "敬祝教安", "不勝感激"],
  },
];

export const INITIAL_SKILLS: LearnedSkill[] = [
  {
    id: "sk-1",
    category: "詞彙升級",
    skill_name: "消除禁用詞（有、看、聽、好、很）",
    mastery_level: 3,
    practice_count: 5,
    best_example_sentence: "操場旁邊佇立著一棵枝繁葉茂的鳳凰木。",
    last_reviewed_at: "2026-12-13T10:00:00Z",
    formula: "刪去「有、看、聽、好、很」，換成精準動詞或四字成語！",
    model_example: "原句：花園有很多花，很好看。→ 升級：花園裡百花爭豔，奼紫嫣紅的景象映入眼簾。",
  },
  {
    id: "sk-2",
    category: "修辭手法",
    skill_name: "反問句",
    mastery_level: 4,
    practice_count: 6,
    best_example_sentence:
      "老師們一絲不苟地批改作業，這難道不是校園裡最美的一道風景嗎？",
    last_reviewed_at: "2026-12-13T18:00:00Z",
    formula: "用疑問句表達強烈肯定（難道不是…嗎？），結尾必殺技！",
    model_example: "這份默默付出的母愛，難道不值得我用一生去珍惜嗎？",
  },
  {
    id: "sk-3",
    category: "修辭手法",
    skill_name: "排比句",
    mastery_level: 3,
    practice_count: 4,
    best_example_sentence:
      "小息時，有的同學在球場揮汗如雨，有的在樹蔭下談笑風生，有的在長凳上沉浸書海。",
    last_reviewed_at: "2026-12-12T15:00:00Z",
    formula: "三個結構一致的分句並排，增強節奏感與氣勢。",
    model_example: "母愛是寒冬裡的一碗熱湯，是迷茫時的一盞明燈，更是跌倒後的一雙援手。",
  },
  {
    id: "sk-4",
    category: "修辭手法",
    skill_name: "擬人法",
    mastery_level: 3,
    practice_count: 3,
    best_example_sentence: "微風輕輕拂過，紫荊花瓣隨著節拍翩翩起舞。",
    last_reviewed_at: "2026-12-11T16:00:00Z",
    formula: "讓大自然或物件擁有人的動作、神情或說話能力。",
    model_example: "頑皮的雨點在窗玻璃上敲打著歡快的鼓點。",
  },
  {
    id: "sk-5",
    category: "描寫手法",
    skill_name: "五感描寫（視聽嗅味觸）",
    mastery_level: 2,
    practice_count: 3,
    best_example_sentence:
      "陣陣誘人的牛油香氣撲鼻而來，清脆的叮噹聲在耳邊迴盪。",
    last_reviewed_at: "2026-12-10T14:00:00Z",
    formula: "每段至少加入 2 種感官細節，告別枯燥流水帳！",
    model_example: "冰涼的雨水順著額角滑落，耳邊雷聲隆隆，空氣中夾雜著泥土的清新氣息。",
  },
  {
    id: "sk-6",
    category: "結構佈局",
    skill_name: "鳳頭、豬肚、豹尾四段法",
    mastery_level: 3,
    practice_count: 4,
    best_example_sentence: "開頭設問破題，中段波折加五感，結尾昇華道理。",
    last_reviewed_at: "2026-12-12T09:30:00Z",
    formula: "① 鳳頭精短吸睛 → ② 豬肚起因 → ③ 豬肚波折細節 → ④ 豹尾昇華點題。",
    model_example: "寫記敘文時，60% 篇幅集中寫「豬肚二（最緊張/感人的瞬間）」。",
  },
];

export const INITIAL_TYPO_BANK: TypoBankItem[] = [
  {
    id: "tb-1",
    wrong_char: "監",
    correct_char: "藍",
    context_phrase: "__色的長凳",
    correct_streak: 3,
    is_mastered: true,
    created_at: "2026-12-10T10:00:00Z",
  },
  {
    id: "tb-2",
    wrong_char: "到",
    correct_char: "倒",
    context_phrase: "跌__後重新站起來",
    correct_streak: 1,
    is_mastered: false,
    created_at: "2026-12-11T10:00:00Z",
  },
  {
    id: "tb-3",
    wrong_char: "其",
    correct_char: "奇",
    context_phrase: "令人驚__的發現",
    correct_streak: 0,
    is_mastered: false,
    created_at: "2026-12-12T10:00:00Z",
  },
  {
    id: "tb-4",
    wrong_char: "再",
    correct_char: "在",
    context_phrase: "正__操場上跑步",
    correct_streak: 2,
    is_mastered: false,
    created_at: "2026-12-12T15:00:00Z",
  },
  {
    id: "tb-5",
    wrong_char: "拔",
    correct_char: "撥",
    context_phrase: "__開額前的碎髮",
    correct_streak: 0,
    is_mastered: false,
    created_at: "2026-12-13T09:00:00Z",
  },
];

export const INITIAL_GOLD_SENTENCES: GoldSentenceItem[] = [
  {
    id: "gs-1",
    scene: "校園生活",
    sentence:
      "清脆的鐘聲一響，原本寧靜的操場瞬間沸騰起來，同學們的歡笑聲此起彼落。",
    technique: "聽覺描寫＋動靜對比",
    vocab_highlights: ["清脆", "瞬間沸騰", "此起彼落"],
    source: "精選範句",
    created_at: "2026-12-10T09:00:00Z",
  },
  {
    id: "gs-2",
    scene: "家庭親情",
    sentence:
      "看著媽媽在昏黃燈光下默默縫補校服的背影，一股暖流頓時湧上心頭，這難道不是世上最無私的愛嗎？",
    technique: "細節刻畫＋反問昇華",
    vocab_highlights: ["昏黃燈光", "暖流湧上心頭", "無私"],
    source: "精選範句",
    created_at: "2026-12-11T11:00:00Z",
  },
  {
    id: "gs-3",
    scene: "戶外活動",
    sentence:
      "登上太平山頂，維多利亞港宛如一條鑲滿鑽石的璀璨絲帶，令我心曠神怡、流連忘返。",
    technique: "明喻＋四字成語",
    vocab_highlights: ["宛如", "璀璨", "心曠神怡", "流連忘返"],
    source: "精選範句",
    created_at: "2026-12-12T14:00:00Z",
  },
  {
    id: "gs-4",
    scene: "挫折成長",
    sentence:
      "雨水無情地拍打著我的臉龐，我咬緊牙關邁出步伐，終於明白：唯有熬過風雨的幼苗，才能迎來燦爛的陽光。",
    technique: "借景抒情＋哲理豹尾",
    vocab_highlights: ["無情拍打", "咬緊牙關", "迎來燦爛"],
    source: "精選範句",
    created_at: "2026-12-13T08:00:00Z",
  },
];

export const INITIAL_CACHED_MATERIALS: WebMaterialCacheItem[] = [
  {
    id: "wm-1",
    topic_hash: "呈分試真題_p5p6_校園難忘經歷",
    category: "呈分試真題",
    search_query: "香港小五小六呈分試 記敘文 難忘的經歷",
    structured_content: {
      title: "香港高小呈分試常考記敘文：《一件令我難忘的事》審題攻略",
      grade_level: "小五至小六（呈分試）",
      summary:
        "呈分試記敘文最忌寫成「流水帳」，必須聚焦「一個核心轉折點」，並將 60% 篇幅用於描寫高潮時刻的動作、神態與心理變化。",
      prompt_question:
        "在你的小學生活中，總有一件事令你至今難忘。試寫一篇文章，記述這件事的經過及你的感受（不少於 350 字）。",
      outline_tips: [
        "鳳頭：可用「倒敘法」從一件紀念品（獎狀、舊雨傘）引入回憶。",
        "豬肚一：簡明交代時間、地點、人物與起因（不超過全文 20%）。",
        "豬肚二：放大衝突與困難，加入心跳、手心冒汗、對話與眼神描寫。",
        "豹尾：點出「為何難忘」以及這件事如何改變了你。",
      ],
      advanced_vocab: ["歷歷在目", "心如鹿撞", "百感交集", "豁然開朗", "刻骨銘心", "迎難而上"],
      sample_sentences: [
        "每當我翻開相簿，看見那張泛黃的合唱團合照，那次難忘的比賽便立刻歷歷在目。",
        "那一刻，我深深體會到團隊合作比個人耀眼更為珍貴。",
      ],
      key_points: [
        "切忌同時寫兩三件事，必須集中寫「一件」",
        "結尾一定要扣緊「難忘」二字作情感昇華",
      ],
    },
    source_urls: ["https://www.edb.gov.hk/tc/curriculum-development/kla/chi-edu/index.html"],
    usage_count: 5,
    created_at: "2026-12-10T08:00:00Z",
  },
  {
    id: "wm-2",
    topic_hash: "好詞好句_描寫情緒與心理變化",
    category: "好詞好句",
    search_query: "香港小學生 高分中文作文 心理描寫 四字詞 好詞好句",
    structured_content: {
      title: "告別「好開心／好驚」：高小呈分試心理描寫萬用詞句庫",
      grade_level: "小五至小六（呈分試）",
      summary:
        "用具體身體反應（手心冒汗、雙頰發燙、眉開眼笑）代替抽象情緒詞，是表達分突破 25/30 的關鍵。",
      outline_tips: [
        "緊張時：寫心跳聲、呼吸急促、雙手緊握衣角。",
        "內疚時：寫低頭不敢直視、腳步像灌了鉛一樣沉重。",
        "感動時：寫眼眶微紅、鼻頭一酸、一股暖流湧上心頭。",
      ],
      advanced_vocab: ["忐忑不安", "心急如焚", "如釋重負", "欣喜若狂", "垂頭喪氣", "愧疚萬分"],
      sample_sentences: [
        "站在比賽候場區，我忐忑不安，雙手緊緊攥著演講稿，心跳快得像要蹦出胸口。",
        "聽到老師宣佈合格的一刻，我心中那塊大石終於落地，頓時感到如釋重負。",
      ],
      key_points: [
        "「動作＋心理」並寫比單用形容詞更具感染力",
        "避免連續出現多個「非常、十分、覺得」",
      ],
    },
    source_urls: [
      "https://www.edb.gov.hk/tc/curriculum-development/kla/chi-edu/resources/primary/index.html",
    ],
    usage_count: 8,
    created_at: "2026-12-11T09:00:00Z",
  },
  {
    id: "wm-3",
    topic_hash: "實用文格式_書信與建議書格式",
    category: "實用文格式",
    search_query: "香港小學呈分試 實用文 書信 建議書 格式 祝頌語",
    structured_content: {
      title: "呈分試實用文必背：書信與建議書滿分格式清單",
      grade_level: "小五至小六（呈分試）",
      summary:
        "香港小學實用文極重視格式準確度，稱謂頂格、正文首行空兩格、祝頌語分兩行及署名日期缺一不可。",
      outline_tips: [
        "稱謂：頂格寫，後加冒號（如：敬愛的陳校長：）。",
        "問候語：另起一行空兩格（給長輩可用「您好！」）。",
        "正文：分段清楚，每項建議配一個原因及具體做法。",
        "祝頌語：如「敬祝」空兩格，「教安／健康愉快」另起一行頂格。",
        "署名與日期：右下角寫「學生 某某謹上」，下一行寫完整年月日。",
      ],
      advanced_vocab: ["敬愛的", "拋磚引玉", "不勝感激", "身體健康", "教安", "謹上"],
      sample_sentences: [
        "素聞校長一向重視同學的閱讀風氣，現特修函就美化校園閱讀角提出以下兩點建議。",
        "以上僅為個人淺見，懇請校長撥冗垂察，如蒙採納，實屬全體同學之福。",
      ],
      key_points: [
        "對長輩用「敬祝／恭祝」，對平輩用「順祝／祝」",
        "不要忘記「稱謂冒號」與「祝頌語換行頂格」",
      ],
    },
    source_urls: ["https://www.edb.gov.hk/tc/curriculum-development/kla/chi-edu/index.html"],
    usage_count: 6,
    created_at: "2026-12-12T10:00:00Z",
  },
  {
    id: "wm-4",
    topic_hash: "範文結構_步移法描寫文結構",
    category: "範文結構",
    search_query: "香港高小 描寫文 步移法 借景抒情 範文結構",
    structured_content: {
      title: "描寫文不離題秘訣：「步移法 ＋ 借景抒情」四步模板",
      grade_level: "小五至小六（呈分試）",
      summary:
        "解決「有景無情」痛點：每走到一個新景點用過渡句銜接，最後必將景色與人的情感連結。",
      outline_tips: [
        "起：總寫對該地方的整體印象（視覺全景）。",
        "承：過渡句「沿著石階往前走…」，細寫第一個重點景物（視覺＋嗅覺）。",
        "轉：過渡句「轉過彎角，只見…」，細寫第二個互動畫面（聽覺＋人物動態）。",
        "合：借景抒情，說明景物帶給你的啟發或依戀之情。",
      ],
      advanced_vocab: ["步移景換", "柳暗花明", "美不勝收", "心曠神怡", "依依不捨", "流連忘返"],
      sample_sentences: [
        "沿著林蔭小徑蜿蜒前行，鳥語花香撲面而來，令人頓覺煩惱盡消。",
        "夕陽雖已西沉，但這片承載著歡聲笑語的校園風景，早已深深烙印在我的心底。",
      ],
      key_points: [
        "過渡詞必備：踏進、沿著、轉過彎角、抬頭仰望、回首望去",
        "有景必有人，有景必有情",
      ],
    },
    source_urls: ["https://www.edb.gov.hk/tc/curriculum-development/kla/chi-edu/index.html"],
    usage_count: 4,
    created_at: "2026-12-12T18:00:00Z",
  },
];
