// ==========================================================================
// MULA AI — Clean, Executive Worldwide Multilingual Anime Assistant
// 100% Serverless & Zero API Key!
// Layer 1: Native built-in NLP & natural replies for 18+ major world languages
//          (English, বাংলা, Banglish, हिन्दी, 日本語, 한국어, 中文, Español,
//           Français, Deutsch, Português, العربية, Русский, Türkçe, Bahasa,
//           Tiếng Việt, Italiano, ไทย) — 0ms, zero rate limits, zero CORS errors!
// Layer 2: CORS-safe MyMemory universal fallback bridge for any other language.
// ==========================================================================

import { AnimeAPI } from './api.js';
import { Storage } from './storage.js';
import { escapeHtml, formatRating, formatCardMeta } from './ui.js';

const STARTER_PROMPTS = [
  'Dark OP MC Action',
  'Like Attack on Titan',
  'Short 12 Ep Masterpiece',
  'Emotional Romance Movie',
  'Surprise Me',
];

// Native multilingual genre matching (0ms, works offline & never rate-limits!)
const GENRE_RULES = [
  {
    genre: 'Action',
    re: /(action|fight|battle|combat|shonen|shounen|martial|war|অ্যাকশন|মারামারি|যুদ্ধ|ফাইট|maramari|एक्शन|लड़ाई|アクション|バトル|戦闘|액션|전투|动作|战斗|热血|acci[oó]n|pelea|lucha|aktion|kampf|a[cç][aã]o|أكشن|اكشن|قتال|экшен|боевик|aksiyon|dövüş|aksi|hành động|azione|แอคชั่น|ต่อสู้)/i,
  },
  {
    genre: 'Fantasy',
    re: /(fantasy|magic|magical|isekai|dragon|sword|dungeon|leveling|kingdom|ফ্যান্টাসি|ম্যাজিক|জাদু|ইসেকাই|फैंटेसी|जादू|ファンタジー|魔法|異世界|판타지|마법|이세계|奇幻|魔法|异世界|fantas[ií]a|magia|fantastique|magie|fantasie|فانتازيا|خيال|سحر|фэнтези|магия|исекай|fantastik|büyü|fantasi|giả tưởng|แฟนตาซี|เวทมนตร์)/i,
  },
  {
    genre: 'Romance',
    re: /(romance|romantic|love|couple|crush|dating|রোমান্স|রোমান্টিক|ভালোবাসা|প্রেম|valobasha|prem|रोमांस|प्यार|लव|恋愛|ラブ|ロマンス|恋|로맨스|연애|사랑|恋爱|爱情|浪漫|rom[aá]ntic|amor|amour|romantik|liebe|رومانسي|حب|романтик|любов|romantik|aşk|romantis|cinta|lãng mạn|tình cảm|โรแมนติก|ความรัก)/i,
  },
  {
    genre: 'Comedy',
    re: /(comedy|funny|laugh|humor|hilarious|parody|কমেডি|হাসি|হাসির|মজার|hasi|hasir|कॉमेडी|हंसी|मजेदार|コメディ|ギャグ|面白い|笑える|코미디|개그|웃긴|喜剧|搞笑|comedia|gracioso|divertido|com[eé]die|dr[oô]le|kom[oö]die|lustig|com[eé]dia|engra[cç]ado|كوميدي|مضحك|комедия|смешн|komedi|komik|lucu|hài|commedia|ตลก|ฮา)/i,
  },
  {
    genre: 'Sci-Fi',
    re: /(sci-?fi|science fiction|space|future|cyberpunk|time travel|alien|সাই-ফাই|ভবিষ্যৎ|মহাকাশ|साइंस|भविष्य|SF|サイバーパンク|宇宙|未来|SF|공상과학|우주|사이버펑크|科幻|赛博朋克|太空|ciencia ficci[oó]n|futuro|espacio|science-fiction|zukunft|fic[cç][aã]o cient[ií]fica|خيال علمي|فضاء|фантастик|космос|киберпанк|bilim kurgu|fiksi ilmiah|khoa học viễn tưởng|ไซไฟ|อวกาศ)/i,
  },
  {
    genre: 'Mystery',
    re: /(mystery|detective|crime|clue|investigation|whodunit|রহস্য|গোয়েন্দা|ডিটেকটিভ|मिस्ट्री|रहस्य|जासूस|ミステリー|推理|探偵|謎|미스터리|추리|탐정|悬疑|推理|侦探|misterio|detective|myst[eè]re|enqu[eê]te|krimi|geheimnis|mist[eé]rio|غموض|تحقيق|детектив|тайна|мистик|gizem|dedektif|misteri|bí ẩn|trinh thám|mistero|ลึกลับ|สืบสวน)/i,
  },
  {
    genre: 'Thriller',
    re: /(thriller|suspense|intense|twist|mind ?blow|mind ?bend|থ্রিলার|সাসপেন্স|টানটান|थ्रिलर|सस्पेंस|サスペンス|スリラー|스릴러|서스펜스|惊悚|suspenso|suspense|spannung|إثارة|تشويق|триллер|gerilim|kịch tính|ระทึกขวัญ)/i,
  },
  {
    genre: 'Psychological',
    re: /(psychological|smart|genius|mind games|dark|deep|trauma|mature|ডার্ক|সাইকোলজিক্যাল|বুদ্ধি|মানসিক|डार्क|साइकोलॉजिकल|ダーク|心理|鬱|頭脳戦|다크|심리|어두운|두뇌|黑暗|心理|暗黑|oscuro|oscura|psicol[oó]gic|sombre|psycholog|d[uü]ster|sombrio|مظلم|نفسي|мрачн|психологич|karanlık|psikolojik|gelap|psikologis|u ám|tâm lý|cupo|ดาร์ก|จิตวิทยา)/i,
  },
  {
    genre: 'Horror',
    re: /(horror|scary|ghost|gore|creepy|vampire|zombie|হরর|ভয়|ভয়ংকর|ভূত|bhoot|हॉरर|डरावना|भूत|ホラー|怖い|恐怖|공포|호러|무서운|恐怖|惊悚|terror|miedo|horreur|effrayant|grusel|رعب|مخيف|ужасы|страшн|korku|horor|seram|kinh dị|orrore|สยองขวัญ|ผี)/i,
  },
  {
    genre: 'Supernatural',
    re: /(supernatural|demon|spirit|curse|exorcist|witch|yokai|সুপারন্যাচারাল|অলৌকিক|দানব|भूत-प्रेत|超常|妖怪|悪魔|呪い|초자연|요괴|악마|超自然|妖怪|恶魔|sobrenatural|surnaturel|übernatürlich|خارق|شياطين|сверхъестествен|doğaüstü|siêu nhiên|เหนือธรรมชาติ)/i,
  },
  {
    genre: 'Drama',
    re: /(drama|sad|cry|crying|emotional|heartbreak|tragic|touching|ড্রামা|কান্না|দুঃখ|ইমোশনাল|কষ্ট|kanna|kosto|दुखद|रोने|इमोशनल|泣ける|感動|切ない|悲しい|ドラマ|슬픈|감동|눈물|드라마|催泪|感人|悲伤|催人泪下|triste|llorar|emotivo|drama|triste|[eé]mouvant|traurig|weinen|chorar|حزين|مؤثر|دراما|грустн|драма|плакать|üzücü|ağlatan|sedih|buồn|cảm động|เศร้า|ซึ้ง|ร้องไห้)/i,
  },
  {
    genre: 'Slice of Life',
    re: /(slice of life|chill|cozy|relax|relaxing|calm|wholesome|healing|peaceful|শান্ত|রিল্যাক্স|চিল|日常|癒し|ほのぼの|일상|힐링|치유|日常|治愈|cotidiano|tranquilo|relajante|tranche de vie|alltag|حياة يومية|هادئ|повседневность|уютн|günlük yaşam|santai|đời thường|ชีวิตประจำวัน)/i,
  },
  {
    genre: 'Sports',
    re: /(sport|sports|football|soccer|basketball|volleyball|boxing|racing|tennis|baseball|স্পোর্টস|খেলা|ফুটবল|ক্রিকেট|स्पोर्ट्स|खेल|スポーツ|サッカー|バスケ|バレー|스포츠|축구|농구|运动|体育|足球|篮球|deportes|f[uú]tbol|sport|esporte|رياضة|كرة|спорт|spor|olahraga|thể thao|กีฬา)/i,
  },
  {
    genre: 'Mecha',
    re: /(mecha|robot|gundam|mech|রোবট|মেকা|メカ|ロボット|메카|로봇|机甲|机器人|robots|آليين|меха|робот)/i,
  },
  {
    genre: 'Adventure',
    re: /(adventure|journey|explore|quest|travel|pirate|অ্যাডভেঞ্চার|অভিযান|एडवेंचर|冒険|アドベンチャー|모험|冒险|aventura|aventure|abenteuer|مغامرة|приключен|macera|petualangan|phiêu lưu|ผจญภัย)/i,
  },
];

const TAG_RULES = [
  { tag: 'Isekai', re: /(isekai|reincarnat|another world|ইসেকাই|異世界|転生|이세계|환생|异世界|转生|исекай)/i },
  { tag: 'Overpowered', re: /(op mc|overpowered|strong mc|strongest|godlike|invincible|পাওয়ারফুল|শক্তিশালী|俺TUEEE|最強|먼치킨|최강|龙傲天|无敌|muy fuerte|s[uú]per fuerte|قوي جدا|имба|сильнейш)/i },
  { tag: 'Revenge', re: /(revenge|betray|vengeance|প্রতিশোধ|復讐|복수|复仇|venganza|انتقام|месть|intikam|balas dendam|trả thù)/i },
  { tag: 'Time Manipulation', re: /(time travel|time loop|সময় ভ্রমণ|タイムリープ|時間移動|타임리프|穿越时空|viaje en el tiempo|سفر عبر الزمن|путешествие во времени)/i },
  { tag: 'School', re: /(school|high school|academy|স্কুল|কলেজ|学園|高校|학교|학원|校园|学院|escuela|colegio|[eé]cole|schule|مدرسة|школа|okul|sekolah|trường học)/i },
  { tag: 'Swordplay', re: /(samurai|ninja|katana|সামুরাই|নিনজা|侍|忍者|사무라이|닌자|武士|忍者)/i },
];

// Native Language Detector (18+ world languages)
function detectLanguage(text) {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u0E00-\u0E7F]/.test(text)) return 'th';

  if (/\b(kono|dekhte|dekha|chai|dao|bhalo|valo|er moto|moto|choto|boro|kanna|hasi|amar|ekta|kichu|aro|kemon|lagbe|bol|bolo|dekhbo|khuje)\b/i.test(text)) {
    return 'banglish';
  }
  if (/\b(mujhe|chahiye|batao|dikhao|accha|bahut|jaisa|jaise|wala|dekho|kuch)\b/i.test(text)) {
    return 'hinglish';
  }
  if (/(recomi[eé]ndame|quiero|dame|busco|pel[ií]cula|parecido|corto|corta|misterio|acci[oó]n|oscuro|espa[nñ]ol|ver un anime|me recomiendas)/i.test(text)) {
    return 'es';
  }
  if (/(je veux|donne[- ]moi|recommande|conseille|similaire|film d|courte?|sombre|com[eé]die|myst[eè]re|fran[cç]ais|regarder)/i.test(text)) {
    return 'fr';
  }
  if (/(ich suche|gib mir|empfiehl|[aä]hnlich|d[uü]ster|kurz|traurig|kom[oö]die|deutsch|schauen)/i.test(text)) {
    return 'de';
  }
  if (/(quero|me indica|recomenda|filme|curto|engra[cç]ado|a[cç][aã]o|mist[eé]rio|portugu[eê]s|assistir)/i.test(text)) {
    return 'pt';
  }
  if (/(bana|[oö]ner|benzer|kısa|karanlık|gizem|üzücü|izlemek|t[uü]rk[cç]e|en iyi)/i.test(text)) {
    return 'tr';
  }
  if (/(carikan|rekomendasi|mirip|pendek|sedih|lucu|aksi|nonton|terbaik|indonesia)/i.test(text)) {
    return 'id';
  }
  if (/(gợi ý|đề xuất|hành động|lãng mạn|bí ẩn|kinh dị|giống|ngắn|xem anime|tiếng việt)/i.test(text)) {
    return 'vi';
  }
  if (/(vorrei|consiglia|azione|mistero|breve|simile|guardare|italiano)/i.test(text)) {
    return 'it';
  }
  return 'en';
}

const LANG_LABELS = {
  Global: 'Global',
  en: 'EN',
  bn: 'বাংলা',
  banglish: 'BN',
  hi: 'हिन्दी',
  hinglish: 'HI',
  ar: 'العربية',
  ja: '日本語',
  ko: '한국어',
  'zh-CN': '中文',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português',
  ru: 'Русский',
  tr: 'Türkçe',
  id: 'Bahasa',
  vi: 'Tiếng Việt',
  it: 'Italiano',
  th: 'ไทย',
};

// Natural, crisp, professional reply templates in 18+ world languages
const REPLIES = {
  curated: {
    en: (l) => `Curated top ${l} recommendations for you:`,
    bn: (l) => `আপনার পছন্দ অনুযায়ী সেরা ${l} অ্যানিমেগুলো নিচে দেওয়া হলো:`,
    banglish: (l) => `Tomar pochondo onujayi sera ${l} anime gulo niche dilam:`,
    hi: (l) => `आपकी पसंद के अनुसार बेहतरीन ${l} एनीमे यहाँ हैं:`,
    hinglish: (l) => `Aapki pasand ke hisaab se best ${l} anime yeh rahe:`,
    ja: (l) => `「${l}」のおすすめ人気アニメを厳選しました：`,
    ko: (l) => `취향에 맞는 최고의 ${l} 애니메이션을 엄선했습니다:`,
    'zh-CN': (l) => `为您精选了以下高分 ${l} 动漫推荐：`,
    es: (l) => `Aquí tienes los mejores animes de ${l} seleccionados para ti:`,
    fr: (l) => `Voici notre sélection des meilleurs animés ${l} pour vous :`,
    de: (l) => `Hier sind die besten ${l}-Anime-Empfehlungen für dich:`,
    pt: (l) => `Aqui estão os melhores animes de ${l} selecionados para você:`,
    ar: (l) => `إليك أفضل ترشيحات أنمي (${l}) المختارة لك:`,
    ru: (l) => `Вот лучшие подборки аниме в жанре ${l} для вас:`,
    tr: (l) => `Senin için seçtiğimiz en iyi ${l} animeleri:`,
    id: (l) => `Berikut rekomendasi anime ${l} terbaik untukmu:`,
    vi: (l) => `Đây là những bộ anime ${l} hay nhất dành cho bạn:`,
    it: (l) => `Ecco i migliori anime ${l} selezionati per te:`,
    th: (l) => `คัดสรรอนิเมะแนว ${l} ยอดเยี่ยมสำหรับคุณ:`,
  },
  similar: {
    en: (t) => `Top fan-recommended anime similar to "${t}":`,
    bn: (t) => `"${t}"-এর মতো ফ্যানদের সেরা রেকমেন্ডেড অ্যানিমেগুলো:`,
    banglish: (t) => `"${t}"-er moto fan-recommended sera anime gulo:`,
    hi: (t) => `"${t}" जैसे फैंस के सबसे पसंदीदा एनीमे:`,
    hinglish: (t) => `"${t}" jaise top fan-recommended anime:`,
    ja: (t) => `『${t}』が好きな方におすすめの類似アニメ：`,
    ko: (t) => `"${t}"와(과) 비슷한 팬 추천 애니메이션:`,
    'zh-CN': (t) => `与《${t}》风格相似的高分推荐动漫：`,
    es: (t) => `Animes recomendados por fans similares a "${t}":`,
    fr: (t) => `Animés recommandés par les fans similaires à « ${t} » :`,
    de: (t) => `Beliebte Anime-Empfehlungen ähnlich wie „${t}“:`,
    pt: (t) => `Animes recomendados parecidos com "${t}":`,
    ar: (t) => `أفضل الأنميات المشابهة لـ "${t}" بتوصية المتابعين:`,
    ru: (t) => `Лучшие аниме, похожие на «${t}»:`,
    tr: (t) => `"${t}" benzeri en çok önerilen animeler:`,
    id: (t) => `Rekomendasi anime yang mirip dengan "${t}":`,
    vi: (t) => `Những bộ anime tương tự "${t}" được yêu thích nhất:`,
    it: (t) => `Migliori anime simili a "${t}":`,
    th: (t) => `อนิเมะแนะนำที่คล้ายกับ "${t}":`,
  },
  surprise: {
    en: () => 'Here are 4 highly rated picks curated for you:',
    bn: () => 'আপনার জন্য ৪টি হাই-রেটেড সারপ্রাইজ অ্যানিমে বেছে নিলাম:',
    banglish: () => 'Tomar jonno 4ta high-rated surprise anime pick ber kore anlam:',
    hi: () => 'आपके लिए 4 बेहतरीन हाई-रेटेड सरप्राइज़ एनीमे:',
    ja: () => '高評価のおすすめサプライズアニメを4作品ピックアップしました：',
    ko: () => '높은 평점의 깜짝 추천 애니메이션 4편입니다:',
    'zh-CN': () => '为您随机精选了 4 部高评分佳作：',
    es: () => 'Aquí tienes 4 joyas muy bien valoradas elegidas para ti:',
    fr: () => 'Voici 4 pépites très bien notées choisies pour vous :',
    de: () => 'Hier sind 4 erstklassige Überraschungs-Empfehlungen:',
    pt: () => 'Aqui estão 4 ótimos animes escolhidos de surpresa para você:',
    ar: () => 'إليك 4 أنميات عالية التقييم اخترناها لك:',
    ru: () => 'Вот 4 отличных высокооценённых аниме-сюрприза для вас:',
    tr: () => 'Senin için seçtiğimiz yüksek puanlı 4 sürpriz anime:',
    id: () => 'Ini dia 4 anime rating tinggi pilihan kejutan untukmu:',
    vi: () => 'Đây là 4 bộ anime điểm cao được chọn ngẫu nhiên cho bạn:',
    it: () => 'Ecco 4 ottimi anime scelti a sorpresa per te:',
    th: () => 'นี่คือ 4 อนิเมะคะแนนสูงที่คัดมาให้แบบเซอร์ไพรส์:',
  },
  more: {
    en: () => 'Here are more fresh matches for your request:',
    bn: () => 'আপনার পছন্দের সাথে মিলিয়ে আরও কয়েকটি দারুণ অ্যানিমে:',
    banglish: () => 'Tomar pochondo onujayi aro koyekta darun anime dilam:',
    ja: () => 'さらに条件に合うおすすめアニメです：',
    es: () => 'Aquí tienes más recomendaciones que encajan contigo:',
    fr: () => 'Voici d’autres recommandations correspondantes :',
    ar: () => 'إليك المزيد من الترشيحات المناسبة لطلبك:',
    hi: () => 'आपकी पसंद के अनुसार कुछ और बेहतरीन एनीमे:',
    ko: () => '조건에 맞는 추가 추천 애니메이션입니다:',
    'zh-CN': () => '为您带来更多符合条件的推荐：',
    ru: () => 'Вот ещё несколько подходящих рекомендаций:',
  },
  direct: {
    en: (q) => `Closest matches found for "${q}":`,
    bn: (q) => `"${q}" খুঁজে সবচেয়ে কাছাকাছি অ্যানিমেগুলো পাওয়া গেছে:`,
    banglish: (q) => `"${q}" khuje egulo pelam — click korei dekhte parbe:`,
    ja: (q) => `「${q}」の検索結果：`,
    es: (q) => `Resultados más cercanos para "${q}":`,
    fr: (q) => `Résultats les plus pertinents pour « ${q} » :`,
    ar: (q) => `أقرب النتائج للبحث عن "${q}":`,
    hi: (q) => `"${q}" के लिए सबसे सटीक परिणाम:`,
    ko: (q) => `"${q}" 검색 결과입니다:`,
    'zh-CN': (q) => `为您找到与“${q}”最相关的动漫：`,
    ru: (q) => `Наиболее подходящие результаты для «${q}»:`,
  },
  fallback: {
    en: () => 'Tell me a genre, mood, or anime title — e.g. "dark action", "short 12 ep mystery", or "like Attack on Titan".',
    bn: () => 'যেকোনো জনরা, মুড বা অ্যানিমের নাম লিখুন — যেমন "ডার্ক অ্যাকশন", "ছোট রহস্য অ্যানিমে", বা "Naruto-এর মতো"।',
    banglish: () => 'Genre, mood ba anime-er nam likhe jiggesh koro — jemon "dark action", "sad romance movie", ba "Naruto er moto".',
    ja: () => 'ジャンル・気分・作品名を入力してください（例：「泣ける恋愛映画」「短いミステリー」「進撃の巨人みたいなアニメ」）。',
    es: () => 'Dime un género, estado de ánimo o título — ej. "acción oscura", "misterio corto" o "como Attack on Titan".',
    fr: () => 'Indiquez un genre, une ambiance ou un titre — ex. « action sombre », « mystère court » ou « comme Naruto ».',
    ar: () => 'اكتب نوع الأنمي أو المزاج أو اسم أنمي — مثل "أكشن مظلم" أو "أنمي قصير غموض" أو "مثل ناروتو".',
    hi: () => 'कोई भी जॉनर, मूड या एनीमे का नाम लिखें — जैसे "डार्क एक्शन", "शॉर्ट मिस्ट्री" या "नारुतो जैसा"।',
    ko: () => '장르, 분위기 또는 작품명을 입력해 주세요 (예: "다크 액션", "짧은 미스터리", "나루토 같은 애니").',
    'zh-CN': () => '请输入类型、心情或番剧名称，例如：“黑暗动作”、“短篇悬疑”或“类似火影忍者”。',
    ru: () => 'Напишите жанр, настроение или название — например: «мрачный экшен», «короткий детектив» или «похоже на Наруто».',
  },
};

function pickLocalized(bucket, lang, arg) {
  const fn = REPLIES[bucket]?.[lang] || REPLIES[bucket]?.en;
  return typeof fn === 'function' ? fn(arg) : '';
}

// Layer 2 CORS-safe fallback translation via MyMemory (ONLY used if Layer 1 couldn't match!)
async function fallbackTranslateToEnglish(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3600);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 240))}&langpair=autodetect|en`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const translated = json?.responseData?.translatedText;
    const detected = json?.responseData?.detectedLanguage || null;
    if (translated && typeof translated === 'string' && !/MYMEMORY WARNING/i.test(translated)) {
      return { text: translated.trim(), detectedLang: detected };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fallbackTranslateReply(englishText, targetLang) {
  if (!targetLang || targetLang === 'en' || REPLIES.curated[targetLang]) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(englishText)}&langpair=en|${encodeURIComponent(targetLang)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const out = json?.responseData?.translatedText;
    return out && !/MYMEMORY WARNING/i.test(out) ? out.trim() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Extract similarity target in ANY major language ("like X", "X er moto", "Xみたい", "مثل X", "como X", etc.)
function extractSimilarTarget(text) {
  const patterns = [
    /(?:like|similar to|same as|such as|vibe of|como|parecido a|similar a|comme|similaire [àa]|[aä]hnlich wie|igual a|похож\S* на|как|مثل|شبيه ب|mirip|seperti|giống)\s+([^\n,?.!]{2,38})/i,
    /^([^\n,?.!]{2,36}?)\s+(?:er moto|moto|এর মতো|এর মত|মতো|जैसा|जैसे|みたい|みたいな|に似た|같은|비슷한|benzer|gibi)/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m?.[1]) {
      const cleaned = m[1]
        .replace(/(anime|movie|movies|series|show|অ্যানিমে|এনিমে|アニメ|애니|动漫|pel[ií]cula|dao|chai|please|একটা|কিছু)/gi, '')
        .trim();
      if (cleaned.length >= 2) return cleaned;
    }
  }
  return null;
}

export function initMulaAI({ onSelectAnime } = {}) {
  if (document.getElementById('mula-ai-fab')) return;

  let lastQueryConfig = null;
  let lastPage = 1;
  let busy = false;

  const fab = document.createElement('button');
  fab.id = 'mula-ai-fab';
  fab.type = 'button';
  fab.className = 'mula-ai-fab';
  fab.setAttribute('aria-label', 'Open Mula AI Assistant');
  fab.innerHTML = `
    <span class="mula-ai-emblem" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.1 6.4L20.5 10.5l-6.4 2.1L12 19l-2.1-6.4L3.5 10.5l6.4-2.1L12 2z"/>
      </svg>
    </span>
    <span>Mula AI</span>
  `;

  const drawer = document.createElement('section');
  drawer.id = 'mula-ai-drawer';
  drawer.className = 'mula-ai-drawer hidden';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-label', 'Mula AI Assistant');
  drawer.innerHTML = `
    <div class="mula-ai-head">
      <div class="mula-ai-head-left">
        <span class="mula-ai-emblem" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l2.1 6.4L20.5 10.5l-6.4 2.1L12 19l-2.1-6.4L3.5 10.5l6.4-2.1L12 2z"/>
          </svg>
        </span>
        <div>
          <div class="mula-ai-title">
            <span>Mula AI</span>
            <span class="mula-ai-lang-pill" id="mula-ai-lang-pill">Global</span>
          </div>
          <div class="mula-ai-sub">Ask in any language to discover anime</div>
        </div>
      </div>
      <div class="mula-ai-head-btns">
        <button type="button" class="mula-ai-icon-btn" id="mula-ai-clear" title="New Chat" aria-label="New chat">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
        <button type="button" class="mula-ai-icon-btn" id="mula-ai-close" title="Close" aria-label="Close Mula AI">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>

    <div class="mula-ai-messages" id="mula-ai-messages"></div>

    <form class="mula-ai-form" id="mula-ai-form">
      <input
        type="text"
        id="mula-ai-input"
        class="mula-ai-input"
        placeholder="Ask in any language (English, বাংলা, 日本語, Español...)"
        autocomplete="off"
      />
      <button type="submit" class="mula-ai-send" id="mula-ai-send" aria-label="Send">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </button>
    </form>
  `;

  document.body.append(fab, drawer);

  const messagesEl = drawer.querySelector('#mula-ai-messages');
  const formEl = drawer.querySelector('#mula-ai-form');
  const inputEl = drawer.querySelector('#mula-ai-input');
  const sendBtn = drawer.querySelector('#mula-ai-send');
  const langPill = drawer.querySelector('#mula-ai-lang-pill');

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function updateLangPill(langCode) {
    if (!langPill || !langCode) return;
    langPill.textContent = LANG_LABELS[langCode] || langCode.toUpperCase();
  }

  function appendUser(text) {
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg user';
    wrap.innerHTML = `<div class="ai-bubble">${escapeHtml(text)}</div>`;
    messagesEl.appendChild(wrap);
    scrollBottom();
  }

  function appendTyping() {
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg bot';
    wrap.innerHTML = `
      <span class="ai-sender-tag">Mula AI</span>
      <div class="ai-bubble ai-typing" aria-label="Thinking">
        <span></span><span></span><span></span>
      </div>
    `;
    messagesEl.appendChild(wrap);
    scrollBottom();
    return wrap;
  }

  function appendBot(text, { items = [], chips = [] } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'ai-msg bot';

    const tag = document.createElement('span');
    tag.className = 'ai-sender-tag';
    tag.textContent = 'Mula AI';
    wrap.appendChild(tag);

    const bubble = document.createElement('div');
    bubble.className = 'ai-bubble';
    bubble.textContent = text;
    wrap.appendChild(bubble);

    if (items.length) {
      const cardsWrap = document.createElement('div');
      cardsWrap.className = 'ai-cards';
      items.slice(0, 4).forEach((anime) => {
        const score = formatRating(anime);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ai-anime-card';
        card.innerHTML = `
          <img class="ai-anime-thumb" src="${escapeHtml(anime.poster || '')}" alt="${escapeHtml(anime.title)}" referrerpolicy="no-referrer" />
          <div class="ai-anime-info">
            <div class="ai-anime-title">${escapeHtml(anime.title)}</div>
            <div class="ai-anime-meta">
              ${score ? `<span class="ai-anime-score">★ ${score}</span> • ` : ''}${escapeHtml(formatCardMeta(anime))}
            </div>
          </div>
          <span class="ai-anime-arrow" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </span>
        `;
        card.addEventListener('click', () => {
          if (onSelectAnime) {
            setDrawerOpen(false);
            onSelectAnime(anime);
          } else {
            window.location.href = `./player.html?id=${encodeURIComponent(anime.id)}&ep=1`;
          }
        });
        cardsWrap.appendChild(card);
      });
      wrap.appendChild(cardsWrap);
    }

    if (chips.length) {
      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'ai-chips';
      chips.forEach((label) => {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'ai-chip';
        c.textContent = label;
        c.addEventListener('click', () => handleQuery(label));
        chipsWrap.appendChild(c);
      });
      wrap.appendChild(chipsWrap);
    }

    messagesEl.appendChild(wrap);
    scrollBottom();
    return wrap;
  }

  function renderWelcome() {
    messagesEl.innerHTML = '';
    updateLangPill('Global');
    appendBot(
      'Welcome to Mula AI. Ask for any anime, mood, genre, or recommendation in any language — English, বাংলা, 日本語, Español, العربية, Français, 한국어, हिन्दी, or Banglish.',
      { chips: STARTER_PROMPTS }
    );
  }

  function parseSignals(text) {
    const genres = [];
    for (const r of GENRE_RULES) {
      if (r.re.test(text) && !genres.includes(r.genre)) genres.push(r.genre);
    }
    const tags = [];
    for (const r of TAG_RULES) {
      if (r.re.test(text) && !tags.includes(r.tag)) tags.push(r.tag);
    }
    const isMovie = /(movie|movies|film|films|cinema|মুভি|সিনেমা|मूवी|映画|劇場版|영화|극장판|电影|剧场版|pel[ií]cula|filme|فيلم|фильм|phim lẻ|หนัง|มูฟวี่)/i.test(text);
    const isShort = /(short|12 ep|12 episode|1 season|mini|weekend|quick|ছোট|চোট|choto|शॉर्ट|短い|짧은|短篇|corto|corta|court|kurz|curto|قصير|коротк|kısa|pendek|ngắn|breve|สั้น)/i.test(text);
    const isLong = /(long|100 ep|50 ep|বড়|boro|長い|긴|长篇|largo|طويل|длинн)/i.test(text);
    const isAiring = /(airing|ongoing|new|2025|2026|2027|latest|trending|নতুন|notun|ট্রেন্ডিং|新作|最新|신작|新番|nuevo|nouveau|جديد|новинк|yeni|terbaru|mới)/i.test(text);
    const isHiddenGem = /(hidden|underrated|gem|লুকানো|kom popular|কম পপুলার|隠れた名作|숨은 명작|冷门|joya oculta)/i.test(text);
    const isObscure = /(unknown|obscure|rare|underground|unpopular|nobody knows|keu chene na|কেউ চেনে না|অজানা|অপরিচিত|kom porichito|unbekannt|desconocido|inconnu)/i.test(text);
    const isClassic = /(old|retro|classic|vintage|purana|purano|পুরানো|পুরনো|90s|80s|70s|1990|1980|nostalgia|cl[aá]sico|klassiker|قديم|классик)/i.test(text);
    const isTop = /(best|top|masterpiece|greatest|highest|goat|সেরা|ভালো|sera|bhalo|valo|名作|おすすめ|神アニメ|명작|추천|神作|mejor|meilleur|beste|أفضل|лучш|en iyi|terbaik|hay nhất|ดีที่สุด)/i.test(text);
    const isMore = /^(more|show more|next|another|আরও|আরো|aro|aro dao|ar kichu|もっと|더|更多|m[aá]s|plus|mehr|المزيد|ещ[её]|daha fazla|lagi|thêm)$/i.test(text.trim());
    const isWatchlist = /(watchlist|my list|saved list|ওয়াচলিস্ট|マイリスト|위시리스트|mi lista|ma liste|قائمتي)/i.test(text);
    const isSurprise = /(surprise|random|anything|bored|সারপ্রাইজ|যেকোনো|jekono|ランダム|おまかせ|랜덤|아무거나|随机|sorpresa|aleatorio|hasard|zufall|عشوائي|случайн|sürpriz|acak|ngẫu nhiên|สุ่ม)/i.test(text);
    const simTarget = extractSimilarTarget(text);

    return { genres, tags, isMovie, isShort, isLong, isAiring, isHiddenGem, isObscure, isClassic, isTop, isMore, isWatchlist, isSurprise, simTarget };
  }

  async function handleQuery(rawText) {
    const text = rawText.trim();
    if (!text || busy) return;

    busy = true;
    sendBtn.disabled = true;
    appendUser(text);
    const typingEl = appendTyping();

    try {
      let lang = detectLanguage(text);
      let workingText = text;
      let signals = parseSignals(workingText);

      // Layer 2: ONLY if Layer 1 found no genre/mood/intent/similarity AND text looks non-English,
      // try CORS-safe MyMemory translation to handle any rare language on Earth!
      const hasAnySignal =
        signals.genres.length ||
        signals.tags.length ||
        signals.isMovie ||
        signals.isShort ||
        signals.isLong ||
        signals.isAiring ||
        signals.isHiddenGem ||
        signals.isObscure ||
        signals.isClassic ||
        signals.isTop ||
        signals.isMore ||
        signals.isWatchlist ||
        signals.isSurprise ||
        signals.simTarget;

      if (!hasAnySignal) {
        const tr = await fallbackTranslateToEnglish(text);
        if (tr?.text && tr.text.toLowerCase() !== text.toLowerCase()) {
          workingText = `${text} ${tr.text}`;
          signals = parseSignals(workingText);
          if (lang === 'en' && tr.detectedLang && tr.detectedLang !== 'en') {
            lang = tr.detectedLang.split('-')[0];
          }
        }
      }

      updateLangPill(lang);
      const res = await executeSignals(signals, workingText, text, lang);

      let finalReply = res.reply;
      // If language isn't in our 18 native templates (e.g. Polish, Greek, Swahili), translate reply back!
      if (lang !== 'en' && !REPLIES.curated[lang]) {
        const localized = await fallbackTranslateReply(finalReply, lang);
        if (localized) finalReply = localized;
      }

      typingEl.remove();
      appendBot(finalReply, { items: res.items || [], chips: res.chips || [] });
    } catch {
      typingEl.remove();
      appendBot('Could not reach the catalog right now. Please try again in a moment.', {
        chips: ['Surprise Me', 'Dark OP MC Action'],
      });
    } finally {
      busy = false;
      sendBtn.disabled = false;
    }
  }

  async function executeSignals(s, workingText, originalText, lang) {
    // 1. Follow-up "More"
    if (s.isMore && lastQueryConfig) {
      lastPage += 1;
      const res = await AnimeAPI.browse({ ...lastQueryConfig, page: lastPage, perPage: 4 });
      if (res.items.length) {
        return {
          reply: pickLocalized('more', lang),
          items: res.items,
          chips: ['Show More', 'Surprise Me'],
        };
      }
    }

    // 2. Watchlist
    if (s.isWatchlist) {
      const list = Storage.getWatchlist();
      if (!list.length) {
        return {
          reply:
            lang === 'bn'
              ? 'আপনার Watchlist এখনো খালি। যেকোনো পোস্টারে + বাটনে ক্লিক করে অ্যানিমে সেভ করুন।'
              : lang === 'banglish'
                ? 'Tomar Watchlist ekhono khali. Jekono poster-e + click kore anime save koro.'
                : 'Your Watchlist is currently empty. Save any anime using the + button on its poster first.',
          chips: ['Surprise Me', 'Dark OP MC Action'],
        };
      }
      const picks = [...list].sort(() => Math.random() - 0.5).slice(0, 3);
      return {
        reply: pickLocalized('curated', lang, 'Watchlist'),
        items: picks,
      };
    }

    // 3. Surprise / Random (draws across eras & popularity tiers — never same famous 20!)
    if (s.isSurprise) {
      const tiers = [
        { countryOfOrigin: 'JP', minScore: 74, popularityMin: 3000, popularityMax: 65000, sort: 'SCORE_DESC', maxP: 20 },
        { countryOfOrigin: 'JP', minScore: 67, popularityMin: 300, popularityMax: 15000, sort: 'SCORE_DESC', maxP: 20 },
        { countryOfOrigin: 'JP', yearMin: 1975, yearMax: 2006, minScore: 72, sort: 'SCORE_DESC', maxP: 18 },
        { countryOfOrigin: 'JP', yearMin: 2022, minScore: 70, sort: 'POPULARITY_DESC', maxP: 20 },
      ];
      const t = tiers[Math.floor(Math.random() * tiers.length)];
      const randomPage = 1 + Math.floor(Math.random() * t.maxP);
      const { maxP, ...cfg } = t;
      lastQueryConfig = cfg;
      lastPage = randomPage;
      const res = await AnimeAPI.browse({ ...cfg, page: randomPage, perPage: 12 });
      const picks = [...res.items].sort(() => Math.random() - 0.5).slice(0, 4);
      return {
        reply: pickLocalized('surprise', lang),
        items: picks,
        chips: ['Surprise Me', 'Unknown Rare Gems', '90s Classic Anime'],
      };
    }

    // 4. Similarity ("like X", "X er moto", "Xみたい", "مثل X")
    if (s.simTarget) {
      let target = s.simTarget;
      // If target is non-Latin (e.g., Arabic "ناروتو" or Japanese "進撃の巨人"), translate title cleanly for AniList
      if (/[^\x00-\x7F]/.test(target)) {
        const tr = await fallbackTranslateToEnglish(target);
        if (tr?.text) target = tr.text;
      }
      const sim = await AnimeAPI.findSimilarByTitle(target);
      if (sim?.items?.length) {
        return {
          reply: pickLocalized('similar', lang, sim.matchedTitle),
          items: sim.items.slice(0, 4),
          chips: ['Dark OP MC Action', 'Surprise Me'],
        };
      }
    }

    // 5. Smart Genre / Tag / Format / Era / Popularity / Length Discovery
    if (s.genres.length || s.tags.length || s.isMovie || s.isShort || s.isLong || s.isAiring || s.isHiddenGem || s.isObscure || s.isClassic || s.isTop) {
      const cfg = {
        genres: s.genres.length ? s.genres.slice(0, 2) : null,
        tags: s.tags.length ? s.tags.slice(0, 1) : null,
        format: s.isMovie ? 'MOVIE' : null,
        countryOfOrigin: s.isObscure || s.isHiddenGem || s.isClassic || s.isAiring ? 'JP' : null,
        yearMin: s.isClassic ? 1965 : s.isAiring ? 2025 : null,
        yearMax: s.isClassic ? 2005 : null,
        popularityMin: s.isObscure ? 250 : s.isHiddenGem ? 4000 : null,
        popularityMax: s.isObscure ? 12000 : s.isHiddenGem ? 65000 : null,
        status: s.isAiring && !s.isMovie ? 'RELEASING' : null,
        episodesMax: s.isShort && !s.isMovie ? 14 : null,
        episodesMin: s.isLong && !s.isMovie ? 24 : null,
        sort: s.isTop || s.isHiddenGem || s.isObscure || s.isClassic ? 'SCORE_DESC' : s.isAiring ? 'START_DATE_DESC' : 'POPULARITY_DESC',
        minScore: s.isObscure ? 66 : s.isHiddenGem ? 75 : null,
      };
      const startPage = s.isObscure || s.isHiddenGem ? 1 + Math.floor(Math.random() * 4) : 1;
      lastQueryConfig = cfg;
      lastPage = startPage;

      let res = await AnimeAPI.browse({ ...cfg, page: startPage, perPage: 4 });
      if (!res.items.length && startPage > 1) {
        res = await AnimeAPI.browse({ ...cfg, page: 1, perPage: 4 });
      }
      if (!res.items.length && cfg.tags) {
        cfg.tags = null;
        res = await AnimeAPI.browse({ ...cfg, page: 1, perPage: 4 });
      }
      if (!res.items.length && cfg.genres?.length > 1) {
        cfg.genres = [cfg.genres[0]];
        res = await AnimeAPI.browse({ ...cfg, page: 1, perPage: 4 });
      }

      if (res.items.length) {
        const labelParts = [...s.genres, ...s.tags];
        if (s.isObscure) labelParts.push('Unknown / Rare');
        else if (s.isHiddenGem) labelParts.push('Hidden Gems');
        if (s.isClassic) labelParts.push('Retro Classics');
        if (s.isShort) labelParts.push('Short');
        if (s.isMovie) labelParts.push('Movies');
        const label = labelParts.join(' • ') || (s.isAiring ? 'Latest 2025–26' : 'Top Rated');

        return {
          reply: pickLocalized('curated', lang, label),
          items: res.items,
          chips: ['Show More', 'Unknown Rare Gems', 'Surprise Me'],
        };
      }
    }

    // 6. Direct Title Lookup
    const cleaned = workingText
      .replace(/\b(find|search|watch|anime|show me|give me|recommend|suggest|i want|to watch|some|please)\b/gi, '')
      .trim() || originalText;

    let direct = await AnimeAPI.browse({ search: cleaned, sort: 'POPULARITY_DESC', perPage: 4 });
    if (!direct.items.length && cleaned !== originalText) {
      direct = await AnimeAPI.browse({ search: originalText, sort: 'POPULARITY_DESC', perPage: 4 });
    }

    if (direct.items.length) {
      return {
        reply: pickLocalized('direct', lang, originalText.slice(0, 32)),
        items: direct.items,
        chips: [`Like ${direct.items[0].title.slice(0, 22)}`, 'Surprise Me'],
      };
    }

    return {
      reply: pickLocalized('fallback', lang),
      chips: STARTER_PROMPTS.slice(0, 3),
    };
  }

  // Toggle Drawer (shared by Desktop FAB + Mobile Nav Center Button + Player Header Button)
  function setDrawerOpen(opening) {
    drawer.classList.toggle('hidden', !opening);
    fab.classList.toggle('open', opening);
    document.body.classList.toggle('mula-ai-open', opening);
    document.querySelectorAll('[data-open-mula-ai]').forEach((btn) => {
      btn.classList.toggle('open', opening);
    });
    if (opening) {
      if (!messagesEl.children.length) renderWelcome();
      setTimeout(() => inputEl.focus(), 80);
    }
  }

  fab.addEventListener('click', () => {
    setDrawerOpen(drawer.classList.contains('hidden'));
  });

  // Delegated listener guarantees mobile triggers always work even across dynamic renders
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest?.('[data-open-mula-ai]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    setDrawerOpen(drawer.classList.contains('hidden'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.classList.contains('hidden')) {
      setDrawerOpen(false);
    }
  });

  drawer.querySelector('#mula-ai-close').addEventListener('click', () => {
    setDrawerOpen(false);
  });

  drawer.querySelector('#mula-ai-clear').addEventListener('click', () => {
    lastQueryConfig = null;
    lastPage = 1;
    renderWelcome();
  });

  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = '';
    handleQuery(val);
  });
}
