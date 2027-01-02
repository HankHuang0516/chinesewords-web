// 產生美術清單 docs/art/manifest.json。
// 教材圖以 art 描述為準：同一課 art 描述相同合併成一張。
// 用法：node scripts/gen-art-manifest.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const KB = 1024;
const entries = [];
// id 由 art 描述雜湊決定（與 src/art/Art.tsx 的 artIdFor 相同演算法），程式不用帶對照表。
export function artHash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, '0');
}

function add({ id, kind, lesson, art, maxBytes, screens }) {
  const path = `public/art/${id}.webp`;
  entries.push({ id, path, kind, lesson, art, maxBytes, screens });
  return id;
}

// 介面圖示（id 固定，程式以 ui/<name> 引用）
const UI = [
  ['rainbow', '彩虹', ['首頁標題', '載入畫面']],
  ['sprout', '小芽苗', ['首頁課卡預設', '這一課還沒準備好']],
  ['home', '房子', ['回首頁按鈕']],
  ['heart', '紅心', ['小測驗心']],
  ['heart-broken', '碎掉的心', ['小測驗心']],
  ['star', '金色星星', ['星星計分', '撒星星', '地圖站點']],
  ['star-empty', '空心星星', ['小測驗星星']],
  ['arrow-left', '左箭頭', ['返回按鈕', '故事書上一頁']],
  ['arrow-right', '右箭頭', ['下一步/下一題/下一頁按鈕']],
  ['link', '連結符號', ['關於頁外部連結']],
  ['eye', '眼睛', ['生字頁看筆順提示']],
  ['pencil', '鉛筆', ['生字頁寫字']],
  ['speaker', '喇叭', ['念字/聽聽看按鈕', '無台灣語音提示']],
  ['puzzle', '拼圖', ['開始拼按鈕']],
  ['lock', '鎖頭', ['未開放版本/年級/站點']],
  ['gear', '齒輪', ['設定']],
  ['family', '一家人', ['家長頁入口與標題']],
  ['balloon', '氣球', ['小測驗站點與標題']],
  ['book', '故事書', ['故事書站點/標題', '家長頁故事進度']],
  ['map', '地圖', ['回地圖按鈕']],
  ['party', '慶祝彩帶', ['答對了', '課程完成']],
  ['info', '資訊符號', ['關於頁標題']],
  ['play', '播放三角形', ['筆順重播按鈕']],
  ['finger-up', '手指往上指', ['小測驗第一題示範']],
];
for (const [name, art, screens] of UI) {
  add({ id: `ui/${name}`, kind: '介面圖示', lesson: null, art, maxBytes: 20 * KB, screens });
}

// 首頁專用：從核准目標圖取出的原始黏土零件。
const HOME_SKINS = [
  ['title-tablet','平板橘色標題牌'], ['title-phone','手機橘色標題牌'],
  ['mascot-tablet','平板首頁小芽'], ['mascot-phone','手機首頁小芽'],
  ['play','課卡橘色播放鈕'], ['plaque','課卡奶油文字牌'],
  ...Array.from({length:6}, (_,i)=>[`grade-${i+1}`,`第 ${i+1} 個年級分頁`]),
  ...Array.from({length:6}, (_,i)=>[`card-${i+1}`,`第 ${i+1} 種課卡邊框`]),
];
for (const [name, art] of HOME_SKINS) {
  add({id:`ui/home-skins/${name}`,kind:'介面圖示',lesson:null,art,maxBytes:30 * KB,screens:['首頁']});
}

// 黏土關卡和生字頁的零件來自核准目標圖，只在已接上美術的課載入。
const STAGE_SKINS = {
  back:'橘色黏土返回鈕', 'map-done':'金黃完成站和綠色勾勾', 'map-current':'藍色目前站',
  'map-locked':'灰色鎖住站', 'map-kids':'拍拍手的兩位小朋友', 'map-mascot':'地圖小芽',
  'map-next':'地圖繼續按鈕', 'stroke-title':'生字頁的奶油標題牌', 'stroke-frame':'米字格橘色黏土畫架',
  'stroke-replay':'藍色筆順播放鈕', 'stroke-write':'黃色寫字鈕', 'stroke-say':'藍色朗讀鈕',
  'stroke-next':'橘色下一步黏土鈕',
  'word-art':'拼詞畫架與拍拍手場景','word-tray':'拼詞綠色字卡托盤',
  'word-slot':'拼詞黃色放置格','word-tile':'拼詞奶油字卡','practice-next':'練習下一步橘色黏土鈕',
  'sentence-title':'拼句黃色標題框','sentence-back':'拼句藍色返回鈕','sentence-art':'拼句草地上的拍拍手場景',
  'quiz-panel':'小測驗黃色牌匾','quiz-tile':'小測驗橘色字卡','quiz-next':'小測驗藍色下一步',
  'quiz-dot-done':'小測驗黃色進度點','quiz-dot-todo':'小測驗奶油色進度點',
  'story-paper':'展開的故事書右側紙頁','story-prev':'故事書上一頁','story-next':'故事書下一頁','story-say':'故事書朗讀',
};
for (const [name, art] of Object.entries(STAGE_SKINS)) {
  add({id:`ui/stage-skins/${name}`,kind:'介面圖示',lesson:'k1-01',art,maxBytes:30 * KB,
    screens:name.startsWith('map-') ? ['課程地圖'] : name.startsWith('stroke-') ? ['生字頁筆順'] : name.startsWith('word-') ? ['拼詞'] : name.startsWith('sentence-') ? ['拼句'] : name.startsWith('quiz-') ? ['小測驗'] : name.startsWith('story-') ? ['故事書'] : ['課程地圖','生字頁筆順','拼詞','拼句']});
}

// 小朋友要有腳：上半身沿用 map-kids，腿和鞋取自同角色的 complete-kids、settings-girl 全身圖。
add({id:'ui/stage-skins/map-kids-full',kind:'介面圖示',lesson:null,
  art:'拍拍手的兩位小朋友（全身，站在草地上）',maxBytes:60 * KB,screens:['課程地圖','關於']});

// 驗收過的設定面板是共用介面素材，不屬於某一課。
add({id:'ui/stage-skins/settings-panel',kind:'介面圖示',lesson:null,
  art:'設定頁綠色黏土框與奶油色面板',maxBytes:30 * KB,screens:['設定']});

// 裁自已核准的目標圖；獎座上的星星、愛心由實際作答結果另畫。
for (const [id, art, screen] of [
  ['quiz-cheer-board', '小朋友在綠色黏土板裡歡呼', '小測驗答對'],
  ['quiz-podium', '紅毯金邊黏土領獎台', '小測驗結算'],
]) {
  add({id:`ui/stage-skins/${id}`,kind:'介面圖示',lesson:null,
    art,maxBytes:60 * KB,screens:[screen]});
}

add({id:'ui/stage-skins/about-help',kind:'介面圖示',lesson:null,
  art:'從關於頁目標圖裁切的粉色黏土問號',maxBytes:30 * KB,screens:['關於']});

// 第 2 輪：由已驗收的 B 版目標圖裁切，所有文字仍由網頁呈現。
for (const [name, art, screen, limit] of [
  [
    "quiz-result-title-r2",
    "測驗結算置中的黏土標題牌",
    "測驗結算",
    30
  ],
  [
    "quiz-result-flags-left-r2",
    "測驗結算左上彩旗",
    "測驗結算",
    30
  ],
  [
    "quiz-result-flags-right-r2",
    "測驗結算右上彩旗",
    "測驗結算",
    30
  ],
  [
    "r2-settings-headphones",
    "黏土耳機",
    "設定",
    30
  ],
  [
    "r2-settings-megaphone",
    "黏土喇叭",
    "設定",
    30
  ],
  [
    "r2-settings-orange",
    "橘色黏土試聽鈕",
    "設定",
    30
  ],
  [
    "complete-back",
    "藍色圓形返回故事書按鈕",
    "課程完成",
    30
  ],
  [
    "complete-title",
    "毛邊奶油黏土標題牌",
    "課程完成",
    30
  ],
  [
    "complete-home",
    "藍色黏土回家鈕",
    "課程完成",
    30
  ],
  [
    "complete-kids",
    "課程完成歡呼的兩位主角",
    "課程完成",
    60
  ]
]) {
  add({id:`ui/stage-skins/${name}`,kind:"介面圖示",lesson:null,art,maxBytes:limit * KB,screens:[screen]});
}

add({id:'ui/stage-skins/quiz-result-replay-r2',kind:'介面圖示',lesson:null,
  art:'從核准結算目標裁切的藍色循環箭頭',maxBytes:30 * KB,screens:['測驗結算']});

add({id:'ui/stage-skins/stroke-mascot-r2',kind:'介面圖示',lesson:null,
  art:'從核准筆順目標裁切的小芽抱鉛筆',maxBytes:30 * KB,screens:['筆順']});

add({id:'ui/stage-skins/stroke-repeat-r2',kind:'介面圖示',lesson:null,
  art:'從核准筆順目標裁切的紫色重播鈕',maxBytes:30 * KB,screens:['筆順']});

add({id:'ui/stage-skins/story-sleeping-basket',kind:'介面圖示',lesson:null,
  art:'從核准故事書目標裁切的籃中睡覺小芽',maxBytes:30 * KB,screens:['故事書']});

add({id:'ui/stage-skins/word-mascot-r3',kind:'介面圖示',lesson:null,
  art:'從核准拼詞目標裁切的拿指揮棒小芽',maxBytes:30 * KB,screens:['拼詞']});

// 課卡圖示 + 教材圖
const index = readJson('public/content/index.json');
const lessons = index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons));
for (const l of lessons) {
  add({
    id: `${l.id}/cover`,
    kind: '課卡圖示',
    lesson: l.id,
    art: `《${l.title}》課卡圖：${l.theme ?? l.title}`,
    maxBytes: 80 * KB,
    screens: ['首頁課卡'],
  });
}

const lessonFiles = readdirSync(join(root, 'public/content')).filter((f) => /^(k1b?-\d\d|(kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)\.json$/.test(f)).sort();
for (const file of lessonFiles) {
  const lesson = readJson(`public/content/${file}`);
  // 未成形課檔（例句無 art、quizzes 非分組形狀，如翰林3原始檔）尚未整合，跳過不中斷。
  const appShape = (lesson.chars ?? []).every((c) => (c.sentences ?? []).every((s) => s.art))
    && (lesson.quizzes ?? []).every((q) => Array.isArray(q.items) && q.items.every((i) => i.art));
  if (!appShape) { console.warn(`gen:art 跳過未成形課檔 ${file}`); continue; }
  const seen = new Map(); // art -> entry
  const ensure = (art, kind, screen) => {
    if (seen.has(art)) {
      const e = seen.get(art);
      if (!e.screens.includes(screen)) e.screens.push(screen);
      return e.id;
    }
    const id = `${lesson.id}/${artHash(art)}`;
    const entry = { id, path: `public/art/${id}.webp`, kind, lesson: lesson.id, art, maxBytes: kind === '故事圖' ? 120 * KB : 60 * KB, screens: [screen] };
    entries.push(entry);
    seen.set(art, entry);
    return id;
  };
  for (const c of lesson.chars) {
    for (const s of c.sentences ?? []) ensure(s.art, '生字句子圖', '生字頁拼句');
  }
  for (const q of lesson.quizzes) {
    for (const item of q.items) ensure(item.art, '測驗圖', '小測驗');
  }
  lesson.story.pages.forEach((p, i) => {
    const art = `故事《${lesson.story.title}》第${i + 1}頁：${p.text}`;
    ensure(art, '故事圖', '故事書');
  });
}


// 全螢幕背景圖（B 3D 黏土風，照目標圖 docs/target/ 生；每畫面 iPad/手機各一張）
const BG_SCREENS = [
  ['home', '首頁', '國小認字寫字入口全景：黏土小路、彩虹、小芽苗，中央留白放課卡'],
  ['char-stroke', '生字頁筆順', '安靜的書桌場景，中央留白放米字格'],
  ['char-word', '生字頁拼詞', '拼圖桌場景，中央留白放字卡與格子'],
  ['char-sentence', '生字頁拼句', '句子小劇場場景，中央留白放句子與字卡'],
  ['quiz', '小測驗', '氣球派對場景，中央留白放題目圖與選項'],
  ['locked-grade', '未開放年級', '使用核准的 B 版年級鎖定純背景'],
  ['load-loading', '載入中', '使用核准的 B 版載入畫面純背景'],
  ['load-error', '載入失敗', '使用核准的 B 版載入失敗純背景'],
  ['load-offline', '離線', '使用核准的 B 版離線純背景'],
  ['quiz-correct', '測驗答對', '使用核准的 B 版答對純背景'],
  ['quiz-wrong', '測驗答錯', '使用核准的 B 版答錯純背景'],
  ['quiz-result', '測驗結算', '使用核准的 B 版結算純背景'],
  ['story', '故事書', '翻開的故事書場景，中央留白放故事圖與文字'],
  ['parent', '家長頁', '溫和的家庭書房場景，中央留白放進度表'],
  ['settings', '設定', '簡單的工具桌場景，中央留白放設定選項'],
  ['about', '關於', '小芽苗與國小認字寫字的簡潔場景，中央留白放說明文字'],
];
for (const [screen, label, art] of BG_SCREENS) {
  for (const [variant, size, maxBytes] of [['tablet', 'iPad 橫向 4:3', 250 * KB], ['phone', '手機直向 9:19.5', 180 * KB]]) {
    add({
      id: `bg/${screen}-${variant}`,
      kind: '背景圖',
      lesson: null,
      art: `${label}全螢幕背景（${size}）：${art}`,
      maxBytes,
      screens: [label],
    });
  }
}
for (const l of lessons) {
  for (const [variant, size, maxBytes] of [['tablet', 'iPad 橫向 4:3', 250 * KB], ['phone', '手機直向 9:19.5', 180 * KB]]) {
    add({
      id: `bg/map-${l.id}-${variant}`,
      kind: '背景圖',
      lesson: l.id,
      art: `《${l.title}》課程地圖全螢幕背景（${size}）：${l.theme ?? l.title}主題的黏土場景，中央留空讓程式畫路線與站點`,
      maxBytes,
      screens: ['課程地圖'],
    });
  }
}

const counts = {};
for (const e of entries) counts[e.kind] = (counts[e.kind] ?? 0) + 1;
const manifest = {
  note: 'Dot 生圖清單：每張圖生好後放 path 指定位置（WebP，不超過 maxBytes）。同一課 art 描述相同已合併。',
  total: entries.length,
  counts,
  entries,
};
// 看板卡 1571 寫入端遷移：不整檔覆寫 manifest.json（會洗掉各冊 .d 與 word 條目），
// 只把本次產生的 entries 寫進 docs/art/manifest.d/generated.json，讀時合併。
mkdirSync(join(root, 'docs/art/manifest.d'), { recursive: true });
writeFileSync(join(root, 'docs/art/manifest.d/generated.json'), JSON.stringify({ entries }, null, 1) + '\n');

console.log(`manifest total ${entries.length}`, counts);
