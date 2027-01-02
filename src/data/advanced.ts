// 看板卡 1632：11–20 關資料與題型引擎基礎。
// 老師錄音與其餘詞圖到齊前 ready 一律 false，不開放、不以 TTS 代替。
// Mac 2027-01-02 定案：實錄 47 檔（豬組換飛組、葩改趴、19 關五字用教育部單音、兩組同檔共用）；薄只考ㄅㄠˊ。
export type AdvancedQuestionKind =
  | 'listen-picture' | 'listen-word' | 'listen-tone' | 'blend-blocks'
  | 'listen-spelling' | 'picture-spell' | 'boss';

export interface AdvancedOption { id: string; label: string; zhuyin?: string; artId?: string }
export interface AdvancedQuestion {
  id: string; kind: AdvancedQuestionKind; demo: boolean;
  promptVoiceId: string; targetVoiceId: string;
  target: string; zhuyin: string; options: AdvancedOption[]; answerId: string;
  blocks?: string[];
}
export interface AdvancedLevel {
  id: string; lesson: number; title: string; section: '聲調' | '兩塊拼';
  ready: boolean; questions: AdvancedQuestion[];
}

const q = (
  lesson: number, n: number, kind: AdvancedQuestionKind, target: string, zhuyin: string,
  targetVoiceId: string, options: AdvancedOption[], answerId: string, blocks?: string[],
): AdvancedQuestion => ({
  id: `bpmf-${lesson}-q${String(n).padStart(2, '0')}`, kind, demo: n <= 2,
  promptVoiceId: kind === 'listen-tone' ? 'P02' : kind === 'blend-blocks' ? 'P03'
    : kind === 'listen-spelling' ? 'P04' : kind === 'picture-spell' ? 'P05' : 'P01',
  targetVoiceId, target, zhuyin, options, answerId, blocks,
});
const pic = (id: string, label: string, zhuyin?: string, artId?: string): AdvancedOption =>
  ({ id, label, zhuyin, artId });
const toneWords = [
  ['媽', 'ㄇㄚ', 'W11-01', 'bpmf-advanced/ma'], ['罵', 'ㄇㄚˋ', 'W11-02', 'bpmf-advanced/ma4'],
  ['湯', 'ㄊㄤ', 'W11-03', 'bpmf-advanced/tang'], ['燙', 'ㄊㄤˋ', 'W11-04', 'bpmf-advanced/tang4'],
  ['包', 'ㄅㄠ', 'W11-05', 'bpmf-advanced/bao'], ['抱', 'ㄅㄠˋ', 'W11-06', undefined],
  ['豬', 'ㄓㄨ', 'W11-07', undefined], ['柱', 'ㄓㄨˋ', 'W11-08', undefined],
] as const;

function toneLevel(lesson: number, title: string, extra: readonly (readonly [string,string,string,string|undefined])[]): AdvancedLevel {
  const words = [...toneWords.slice(0, 4), ...extra];
  const questions = words.map(([label, zhuyin, voice, art], i) => {
    const other = words[(i + 1) % words.length];
    const third = words[(i + 2) % words.length];
    const options = i < 4
      ? [pic(label, label, zhuyin, art), pic(other[0], other[0], other[1], other[3])]
      : [pic(label, label, zhuyin, art), pic(other[0], other[0], other[1], other[3]), pic(third[0], third[0], third[1], third[3])];
    return q(lesson, i + 1, 'listen-picture', label, zhuyin, voice, options, label);
  });
  // 每關備 10 題：8 個詞各一題，後 2 題換干擾項複習前兩詞。
  questions.push(q(lesson, 9, 'listen-word', words[0][0], words[0][1], words[0][2],
    [pic(words[0][0], words[0][0], words[0][1]), pic(words[1][0], words[1][0], words[1][1])], words[0][0]));
  questions.push(q(lesson, 10, 'listen-word', words[2][0], words[2][1], words[2][2],
    [pic(words[2][0], words[2][0], words[2][1]), pic(words[3][0], words[3][0], words[3][1])], words[2][0]));
  return { id: `bpmf-${lesson}`, lesson, title, section: '聲調', ready: false, questions };
}

const blendRows: Record<number, [string, string, string, string[], string][]> = {
  16: [['巴','ㄅㄚ','S16-01',['ㄅ','ㄚ'],'爸'],['趴','ㄆㄚ','S16-02',['ㄆ','ㄚ'],'爬'],['媽','ㄇㄚ','S16-03',['ㄇ','ㄚ'],'媽'],['發','ㄈㄚ','S16-04',['ㄈ','ㄚ'],'髮'],['爸','ㄅㄚˋ','W16-01',['ㄅ','ㄚˋ'],'巴'],['爬','ㄆㄚˊ','W16-02',['ㄆ','ㄚˊ'],'趴'],['髮','ㄈㄚˇ','W16-03',['ㄈ','ㄚˇ'],'發'],['媽','ㄇㄚ','W11-01',['ㄇ','ㄚ'],'巴']],
  17: [['搭','ㄉㄚ','S17-01',['ㄉ','ㄚ'],'大'],['他','ㄊㄚ','S17-02',['ㄊ','ㄚ'],'拿'],['拿','ㄋㄚ','S17-03',['ㄋ','ㄚ'],'拉'],['拉','ㄌㄚ','S17-04',['ㄌ','ㄚ'],'搭'],['大','ㄉㄚˋ','W17-01',['ㄉ','ㄚˋ'],'搭'],['他','ㄊㄚ','W17-02',['ㄊ','ㄚ'],'大'],['拿','ㄋㄚˊ','W17-03',['ㄋ','ㄚˊ'],'拉'],['辣','ㄌㄚˋ','W17-04',['ㄌ','ㄚˋ'],'大']],
  18: [['嘎','ㄍㄚ','S18-01',['ㄍ','ㄚ'],'哥'],['咖','ㄎㄚ','S18-02',['ㄎ','ㄚ'],'渴'],['哈','ㄏㄚ','S18-03',['ㄏ','ㄚ'],'喝'],['哥','ㄍㄜ','W18-01',['ㄍ','ㄜ'],'嘎'],['渴','ㄎㄜˇ','W18-02',['ㄎ','ㄜˇ'],'咖'],['喝','ㄏㄜ','W18-03',['ㄏ','ㄜ'],'哈'],['嘎','ㄍㄚ','S18-01',['ㄍ','ㄚ'],'哈'],['哈','ㄏㄚ','S18-03',['ㄏ','ㄚ'],'嘎']],
  19: [['知','ㄓ','SYM-ㄓ',['ㄓ'],'吃'],['吃','ㄔ','SYM-ㄔ',['ㄔ'],'詩'],['詩','ㄕ','SYM-ㄕ',['ㄕ'],'日'],['日','ㄖˋ','W19-04',['ㄖˋ'],'知'],['資','ㄗ','SYM-ㄗ',['ㄗ'],'次'],['次','ㄘˋ','W19-06',['ㄘˋ'],'思'],['思','ㄙ','SYM-ㄙ',['ㄙ'],'資'],['知','ㄓ','SYM-ㄓ',['ㄓ'],'日']],
};
function blendLevel(lesson: number, title: string): AdvancedLevel {
  const rows = blendRows[lesson];
  const questions = rows.map(([label, zhuyin, voice, blocks, other], i) =>
    q(lesson, i + 1, i % 3 === 2 ? 'listen-spelling' : 'blend-blocks', label, zhuyin, voice,
      [pic(label, label, zhuyin), pic(other, other)], label, blocks));
  questions.push(q(lesson, 9, 'picture-spell', rows[4][0], rows[4][1], rows[4][2],
    [pic(rows[4][0], rows[4][0], rows[4][1]), pic(rows[5][0], rows[5][0], rows[5][1])], rows[4][0], rows[4][3]));
  questions.push(q(lesson, 10, 'listen-spelling', rows[0][0], rows[0][1], rows[0][2],
    [pic(rows[0][0], rows[0][0], rows[0][1]), pic(rows[1][0], rows[1][0], rows[1][1])], rows[0][0], rows[0][3]));
  return { id: `bpmf-${lesson}`, lesson, title, section: '兩塊拼', ready: false, questions };
}
function bossLevel(lesson: 15 | 20, source: AdvancedLevel[]): AdvancedLevel {
  const pool = source.flatMap((l) => l.questions.filter((x) => !x.demo));
  const questions = pool.slice(0, 12).map((x, i) => ({
    ...x, id: `bpmf-${lesson}-q${String(i + 1).padStart(2, '0')}`,
    kind: 'boss' as const, demo: i < 2,
  }));
  return { id: `bpmf-${lesson}`, lesson, title: lesson === 15 ? '聲調小魔王' : '兩拼小魔王',
    section: lesson === 15 ? '聲調' : '兩塊拼', ready: false, questions };
}

const l11 = toneLevel(11, '一聲和四聲', toneWords.slice(4));
const l12 = toneLevel(12, '一聲和二聲', [['麻','ㄇㄚˊ','W12-01',undefined],['糖','ㄊㄤˊ','W12-02',undefined],['薄','ㄅㄠˊ','W12-03',undefined],['竹','ㄓㄨˊ','W12-04',undefined]]);
const l13 = toneLevel(13, '一聲和三聲', [['馬','ㄇㄚˇ','W13-01',undefined],['躺','ㄊㄤˇ','W13-02',undefined],['寶','ㄅㄠˇ','W13-03',undefined],['煮','ㄓㄨˇ','W13-04',undefined]]);
const l14words = [...toneWords.slice(0, 4),
  ['麻','ㄇㄚˊ','W12-01',undefined],['糖','ㄊㄤˊ','W12-02',undefined],
  ['馬','ㄇㄚˇ','W13-01',undefined],['躺','ㄊㄤˇ','W13-02',undefined]] as const;
const toneOf = (z: string) => z.endsWith('ˊ') ? 2 : z.endsWith('ˇ') ? 3 : z.endsWith('ˋ') ? 4 : 1;
const l14: AdvancedLevel = { id: 'bpmf-14', lesson: 14, title: '四聲綜合', section: '聲調', ready: false,
  questions: [...l14words.map(([label, zhuyin, voice], i) => {
    const tone = toneOf(zhuyin);
    return q(14, i + 1, 'listen-tone', label, zhuyin, voice,
      [1, 2, 3, 4].filter((t) => t === tone || t === tone % 4 + 1)
        .map((t) => pic(String(t), `第${['一','二','三','四'][t - 1]}聲`)), String(tone));
  }),
  q(14, 9, 'listen-tone', '媽', 'ㄇㄚ', 'W11-01', [pic('1','第一聲'), pic('4','第四聲')], '1'),
  q(14, 10, 'listen-tone', '罵', 'ㄇㄚˋ', 'W11-02', [pic('4','第四聲'), pic('1','第一聲')], '4')] };
const blends = [blendLevel(16, 'ㄅㄆㄇㄈ兩塊拼'), blendLevel(17, 'ㄉㄊㄋㄌ兩塊拼'),
  blendLevel(18, 'ㄍㄎㄏ兩塊拼'), blendLevel(19, '自己念的音')];

export const ADVANCED_LEVELS: AdvancedLevel[] = [
  l11, l12, l13, l14, bossLevel(15, [l11, l12, l13, l14]), ...blends, bossLevel(20, blends),
];

/** 區內不硬鎖：建議下一關＝順序最前、還沒拿到星的關。 */
export function suggestedAdvancedLevel(stars: Record<string, number[]>): string | null {
  return ADVANCED_LEVELS.find((l) => !(stars[l.id]?.[0] > 0))?.id ?? null;
}

/** 正式題答對數換星（1629 定案）：≥5→3、3–4→2、1–2→1、0→0。 */
export function starsForCorrect(correct: number): number {
  return correct >= 5 ? 3 : correct >= 3 ? 2 : correct >= 1 ? 1 : 0;
}

export interface AdvancedAnswerState { hearts: number; correct: number; mistakes: string[]; hint: 0 | 1 | 2 | 3 }
/** 答錯提示階梯；示範與語音故障不扣心。回傳新狀態與是否答對。 */
export function answerAdvanced(
  state: AdvancedAnswerState, question: AdvancedQuestion, choseId: string, voiceFailed = false,
): { state: AdvancedAnswerState; correct: boolean } {
  if (choseId === question.answerId) {
    return { correct: true, state: { ...state, hint: 0,
      correct: state.correct + (question.demo ? 0 : 1) } };
  }
  const deduct = !question.demo && !voiceFailed;
  return { correct: false, state: {
    hearts: Math.max(0, state.hearts - (deduct ? 1 : 0)),
    correct: state.correct,
    mistakes: question.demo ? state.mistakes : [...state.mistakes, question.id],
    hint: Math.min(3, state.hint + 1) as AdvancedAnswerState['hint'],
  } };
}
