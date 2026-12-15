// 陪伴角色固定聲音（看板 #41/#42 驗收通過的 30 句）。
// 檔案在 public/voice/companions/<角色>/<類別>.mp3.b64：GitHub connector
// 推不了二進位 mp3，照既有慣例存單行 base64，播放時 fetch 後解碼（見 say.ts）。
// 類別：01 打招呼、02 鼓勵、03 答錯安慰、04 提示、05 慶祝、06 道別。
// 每個角色永遠同一個固定聲音；國小回饋由 4 位國小角色輪替，
// 圓圓是幼稚園ㄅㄆㄇ 的角色，檔案先放好、國小不播。
import type { FeedbackKind } from './feedback-manifest';

export const companionLines = {
  xiaocheng: ['你來了，我們慢慢開始。', '你很認真，再來。', '沒關係，慢慢寫。', '第一筆在上面喔。', '招牌亮起來了！', '今天到這裡，明天見。'],
  aju: ['嘿！今天玩找字！', '換你試試看！', '我剛剛也寫錯了。', '一起想想看。', '招牌亮了，耶！', '明天再一起找字。'],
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
