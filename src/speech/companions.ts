// 陪伴角色固定聲音（看板 #41/#42 驗收通過的 30 句）。
// 檔案在 public/voice/companions/<角色>/<類別>.mp3.b64：GitHub connector
// 推不了二進位 mp3，照既有慣例存單行 base64，播放時 fetch 後解碼（見 say.ts）。
// 類別：01 打招呼、02 鼓勵、03 答錯安慰、04 提示、05 慶祝、06 道別。
// 每個角色永遠同一個固定聲音；國小回饋由 4 位國小角色輪替，
// 圓圓是幼稚園ㄅㄆㄇ 的角色，檔案先放好、國小不播。
import type { FeedbackKind } from './feedback-manifest';

export const companionLines = {
  xiaocheng: ['你來了，我們慢慢開始。', '你很認真，再來。', '沒關係，慢慢寫。', '第一筆在上面喔。', '招牌亮起來了！', '今天到這裡，明天見。'],
  // #1058：02 是寫完/答對後的鼓勵（sayFeedback correct），不能放上場邀請句。
  // 台詞與 02 音檔已改（2026-12-25 Mac 以 aju 固定聲音重生），
  // voice-sources-176 測試封鎖舊音檔 sha，防舊句音檔回歸。
  aju: ['嘿！今天玩找字！', '你寫得很認真！', '我剛剛也寫錯了。', '一起想想看。', '招牌亮了，耶！', '明天再一起找字。'],
  xiaoya: ['你來了，我好開心。', '你寫得很認真。', '沒關係，再試一次。', '慢慢寫，我看著。', '哇，我學會了！', '明天再教我喔。'],
  teacher: ['小朋友好，我們開始。', '你很認真，再來。', '老師陪你慢慢寫。', '慢慢寫，看清楚。', '大家一起慶祝吧。', '去跟爸爸媽媽說學會的字。'],
  yuanyuan: ['你捏的我，好開心！', '沒關係，慢慢來。', '我也常常選錯。', '再聽一次，好不好？', '我多一個本領了！', '謝謝你捏我出來。'],
} as const;

export type CompanionRole = keyof typeof companionLines;

/** 國小認字寫字的 4 位陪伴角色（圓圓屬ㄅㄆㄇ，不在國小播）。 */
export const elementaryCompanions: readonly CompanionRole[] = ['xiaocheng', 'aju', 'xiaoya', 'teacher'];

/** 回饋種類對應的台詞類別（01..06 的索引）：答錯安慰、鼓勵、慶祝。 */
const feedbackCategory: Record<FeedbackKind, number> = { wrong: 2, correct: 1, complete: 4 };

export type CompanionLine = { role: CompanionRole; text: string; file: string };

export function companionLine(role: CompanionRole, category: number): CompanionLine {
  const text = companionLines[role][category];
  const file = `companions/${role}/${String(category + 1).padStart(2, '0')}.mp3.b64`;
  return { role, text, file };
}

/** 每次回饋換一位國小角色講該類別的台詞；同一角色永遠同一個聲音。 */
export function createCompanionFeedbackRotation() {
  let offset = 0;
  return (kind: FeedbackKind): CompanionLine => {
    const role = elementaryCompanions[offset % elementaryCompanions.length];
    offset++;
    return companionLine(role, feedbackCategory[kind]);
  };
}

// 台詞全目錄（lines.md 規格，看板 #88）：分類輪替不連續重複同一句。
// 看板 #1063：目錄裡的句子大多還沒有錄音，泡泡不可顯示目錄句——
// 小朋友看著字、聽到別的話，會以為念錯字。泡泡只顯示有錄音的那句
// （companionBubbleLine）；新台詞音檔生成後，才逐句開放顯示。
export type LineCategory = 'greeting' | 'prompt' | 'hint' | 'wrong1' | 'wrong2' | 'correct' | 'rest' | 'ending' | 'story';
export const lineCatalog: Record<string, Partial<Record<LineCategory, string[]>>> = {
  xiaocheng: {
    greeting: ['你來了，我們慢慢開始。', '今天也一起找字吧。', '先看一看，再寫寫看。', '我在旁邊陪你。', '準備好了嗎？開始囉。'],
    prompt: ['這個字，我們看筆畫。', '先看老師寫一次。', '這一課的字在這裡。', '我們一筆一筆看。', '招牌的字在這裡。'],
    hint: ['第一筆在上面喔。', '慢慢來，看清楚。', '這一筆要長一點。', '想想剛剛老師寫的。', '沒關係，再看一次。'],
    wrong1: ['差一點點，再試一次。', '沒關係，慢慢寫。', '這一筆再看一次。', '你很認真，再來。', '我們一起再看。'],
    wrong2: ['有點生氣對不對？深呼吸。', '休息一下，再寫一次。', '寫錯沒關係的。', '我陪你，慢慢來。', '先喝口水，再試。'],
    correct: ['你一筆一筆寫得好仔細。', '寫對了，好認真。', '招牌亮起來了！', '你慢慢寫，寫對了。', '太好了，我們找到了。'],
    rest: ['眼睛休息一下吧。', '站起來動一動。', '今天寫很多了，休息。'],
    ending: ['今天到這裡，明天見。', '去跟爸爸媽媽說學會的字。', '小鎮又亮一塊了。', '謝謝你陪我找字。'],
    story: ['風把字吹走了。', '我們把字找回來。', '小芽的葉子長大了。'],
  },
  aju: {
    greeting: ['嘿！今天玩找字！', '我等你好久了！', '走吧，去找字！', '今天我也要寫！', '準備好衝了嗎？'],
    prompt: ['換我先寫寫看！', '這個字我來試！', '看我的，嘿嘿。', '這一課換我帶路。', '字躲在這裡嗎？'],
    hint: ['哎呀，我也卡住了。', '一起想想看。', '第一筆是這樣嗎？', '慢慢寫，不要急。', '看老師寫一次。'],
    wrong1: ['哎呀，我寫錯了。再試一次！', '差一點，我再來！', '沒關係，再寫一次。', '再試一次，你可以的！', '我剛剛也寫錯了。'],
    wrong2: ['有點生氣對不對？深呼吸。', '休息一下，再衝！', '寫錯真的沒關係。', '我陪你再試一次。', '先跳一跳，再寫。'],
    correct: ['哇，你寫得好仔細！', '寫對了，好厲害的努力！', '招牌亮了，耶！', '你慢慢寫就對了！', '我們一起找到了！'],
    rest: ['眼睛要休息喔。', '起來跳一跳吧。', '休息一下再玩。'],
    ending: ['今天到這裡，明天見！', '去跟爸爸媽媽說學會的字。', '明天再一起找字。', '謝謝你陪我玩。'],
    story: ['字飛到哪裡去了？', '我找到一塊招牌！', '慶祝會要開始了！'],
  },
  xiaoya: {
    greeting: ['你來了，我好開心。', '教我寫字，好不好？', '我等你教我。', '今天學什麼字？', '我準備好了。'],
    prompt: ['這個字怎麼寫？教我！', '我看不懂，教我。', '這一筆怎麼寫？', '你先寫，我學你。', '這個字好難喔。'],
    hint: ['慢慢寫，我看著。', '第一筆在哪裡？', '再寫一次給我看。', '我想一想喔。', '這樣寫對嗎？'],
    wrong1: ['沒關係，再試一次。', '我也常常寫錯。', '慢慢來，不急。', '你寫得很認真。', '我們再看一次。'],
    wrong2: ['有點生氣對不對？深呼吸。', '休息一下，好不好？', '寫錯沒關係的。', '我陪你慢慢寫。', '先抱抱，再試一次。'],
    correct: ['哇，我學會了！', '你教得好仔細。', '招牌亮起來了！', '謝謝你教我。', '我的葉子長大了！'],
    rest: ['眼睛休息一下。', '我也想休息了。', '喝口水，休息吧。'],
    ending: ['今天到這裡，明天見。', '去跟爸爸媽媽說學會的字。', '謝謝你教我寫字。', '明天再教我喔。'],
    story: ['字不見了，怎麼辦？', '我們一起找回來。', '我開花了，謝謝你。'],
  },
  teacher: {
    greeting: ['小朋友好，我們開始。', '今天學新的字。', '坐好，我們看黑板。', '慢慢來，不用急。', '準備好了嗎？'],
    prompt: ['跟我念一次。', '看老師寫一次。', '這個字這樣寫。', '我們一起念句子。', '先聽，再寫。'],
    hint: ['第一筆在上面。', '慢慢寫，看清楚。', '這一筆要寫長。', '想想剛剛念的。', '再看一次黑板。'],
    wrong1: ['差一點，再試一次。', '沒關係，慢慢寫。', '這一筆再看一次。', '你很認真，再來。', '我們再念一次。'],
    wrong2: ['有點生氣對不對？深呼吸。', '休息一下，再寫。', '寫錯沒關係的。', '老師陪你慢慢寫。', '先喝口水，再試。'],
    correct: ['你寫得好仔細。', '寫對了，好認真。', '念得好清楚。', '慢慢寫就對了。', '招牌亮起來了。'],
    rest: ['眼睛休息一下。', '站起來動一動。', '休息時間到了。'],
    ending: ['今天到這裡，明天見。', '去跟爸爸媽媽說學會的字。', '回家路上小心喔。', '謝謝小朋友的努力。'],
    story: ['小鎮的招牌亮了。', '大家一起慶祝吧。', '字都找回來了。'],
  },
};

/** 分類台詞輪替：依序換句，不連續重複同一句。 */
export function createLineRotation() {
  const next = new Map<string, number>();
  return (role: string, category: LineCategory): string => {
    const lines = lineCatalog[role]?.[category] ?? [];
    if (!lines.length) return '';
    const key = `${role}:${category}`;
    const i = next.get(key) ?? 0;
    next.set(key, i + 1);
    return lines[i % lines.length];
  };
}

/** 情境分類 → 固定錄音類別（01..06 的索引）。 */
export const lineCategoryAudio: Record<LineCategory, number> = {
  greeting: 0, prompt: 0, hint: 3, wrong1: 2, wrong2: 2, correct: 4, rest: 5, ending: 5, story: 4,
};

/**
 * 看板 #1063：泡泡顯示的句子＝點下去播的那句錄音，永遠同一句。
 * 每位角色只有 6 個錄音檔，台詞目錄約 160 句大多沒錄音；
 * 顯示沒錄音的句子就會出現「字跟聲音不一樣」。
 */
export function companionBubbleLine(role: CompanionRole, category: LineCategory): CompanionLine {
  return companionLine(role, lineCategoryAudio[category]);
}
