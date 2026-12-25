// 圓圓（黏土小孩）台詞：照 docs/companions/lines.md 黏土小孩一節，9 分類共 40 句。
// 每句 ≤2 短句、≤24 字；不念注音本身（教育部音檔念）；固定聲音音檔在
// public/voice/companions/yuanyuan/<分類>-<序號>.mp3.b64。
export type CompanionLineCategory =
  | 'greeting' // 開場問候
  | 'prompt' // 帶題目
  | 'hint' // 提示
  | 'wrong1' // 第一次錯
  | 'wrong2' // 第二次錯
  | 'correct' // 答對
  | 'rest' // 心用完或休息
  | 'ending' // 今天結束
  | 'story'; // 故事情節

export interface CompanionLine {
  category: CompanionLineCategory;
  index: number; // 分類內 1 起
  text: string;
  file: string; // 音檔檔名（不含路徑）；空字串＝還沒有圓圓的錄音，只顯示字、不出聲
}

const RAW: Record<CompanionLineCategory, string[]> = {
  greeting: ['你捏的我，好開心！', '今天學什麼？', '我等你好久了。', '教我新的本領吧。', '我們開始玩吧。'],
  prompt: ['這個怎麼念？聽聽看。', '你先說，我學你。', '再教我一個嘛。', '我看著你喔。', '慢慢來，我學得會。'],
  hint: ['再聽一次，好不好？', '慢慢選，不急。', '想想剛剛聽到的。', '我陪你想一想。', '沒關係，再聽一次。'],
  wrong1: ['差一點，再試一次。', '沒關係，慢慢來。', '我也常常選錯。', '你很認真，再來。', '我們再聽一次。'],
  wrong2: ['有點生氣對不對？深呼吸。', '休息一下，再玩。', '選錯沒關係的。', '我陪你慢慢選。', '先抱抱，再試一次。'],
  correct: ['哇，我學會了！', '你教得好仔細。', '我多一個本領了！', '謝謝你教我。', '我們好棒的努力！'],
  rest: ['眼睛休息一下。', '我也想睡一下。', '休息一下再玩。'],
  ending: ['今天到這裡，明天見。', '去跟爸爸媽媽說學會的。', '謝謝你捏我出來。', '明天再教我喔。'],
  story: ['我會揮手了！', '我會轉圈了！', '大門打開了，聽聽看。'],
};

export const COMPANION_CATEGORIES = Object.keys(RAW) as CompanionLineCategory[];

export const companionLines: Record<CompanionLineCategory, CompanionLine[]> = Object.fromEntries(
  COMPANION_CATEGORIES.map((category) => [
    category,
    RAW[category].map((text, i) => ({
      category,
      index: i + 1,
      text,
      file: `${category}-${String(i + 1).padStart(2, '0')}.mp3.b64`,
    })),
  ]),
) as Record<CompanionLineCategory, CompanionLine[]>;

/** 看板 #998：學完這一關只說這一關的本領；沒對應台詞用「我多一個本領了！」。 */
export function storyLineForAbility(ability: string): CompanionLine {
  const byAbility: Record<string, number> = { '揮手': 1, '轉圈': 2, '開大門': 3 };
  const idx = byAbility[ability];
  if (idx) return companionLines.story[idx - 1];
  return companionLines.correct.find((l) => l.text === '我多一個本領了！')!;
}

/**
 * 孩子還沒玩過時的第一句：還沒捏過圓圓，不說「你捏的我」。
 * 圓圓的聲音還沒錄這一句 → file 先留空（不出聲，也不拿別的聲音代念）；
 * 錄好後放 greeting-first.mp3.b64、補進 index.json、填上檔名就會出聲。
 */
export const firstVisitLine: CompanionLine = { category: 'greeting', index: 0, text: '你好，我是圓圓！', file: '' };

export const allCompanionLines: CompanionLine[] = COMPANION_CATEGORIES.flatMap(
  (c) => companionLines[c],
);

/**
 * 輪替挑一句：同分類不連續重複。startOffset 讓每次進畫面起點不同，
 * 之後照順序輪。回傳挑句函式（每個分類各自記上次）。
 */
export function createLineRotation(startOffset = 0) {
  const last = new Map<CompanionLineCategory, number>();
  const cursor = new Map<CompanionLineCategory, number>();
  return (category: CompanionLineCategory): CompanionLine => {
    const lines = companionLines[category];
    let i = cursor.get(category) ?? (lines.length ? startOffset % lines.length : 0);
    if (lines.length > 1 && last.get(category) === i) i = (i + 1) % lines.length;
    last.set(category, i);
    cursor.set(category, (i + 1) % lines.length);
    return lines[i];
  };
}
