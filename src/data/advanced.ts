// 看板卡 1632：11–20 關資料與題型引擎基礎。
// 老師錄音與其餘詞圖到齊前 ready 一律 false，不開放、不以 TTS 代替。
// Mac 2027-01-02 定案：實錄 47 檔（豬組換飛組、葩改趴、19 關五字用教育部單音、兩組同檔共用）；薄只考ㄅㄠˊ。
// Mac 2027-01-02 21:53 裁定：「罵」錄音沒過不再錄，第 11 關拿掉媽／罵組，
// 改由湯／燙、包／抱、豬／柱三組撐起；媽／麻／馬已過，第 12、13 關照用。
// 第 14 關原用「罵」考四聲，一併換「抱」，免得 11–14 關音交回仍缺 W11-02。
export type AdvancedQuestionKind =
  | 'listen-picture' | 'listen-word' | 'listen-tone' | 'blend-blocks'
  | 'listen-spelling' | 'picture-spell' | 'boss';

export interface AdvancedOption { id: string; label: string; zhuyin?: string; artId?: string }
export interface AdvancedQuestion {
  id: string; kind: AdvancedQuestionKind; demo: boolean;
  promptVoiceId: string; targetVoiceId: string;
  target: string; zhuyin: string; options: AdvancedOption[]; answerId: string;
  blocks?: string[]; round?: 1 | 2; followVoiceId?: string; toneNameVoiceId?: string;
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
  targetVoiceId, target, zhuyin, options: shuffledOptions(lesson, n, options), answerId, blocks,
});
/** 答案位置洗牌（種子固定可重現）：正確答案不永遠排第一。 */
function shuffledOptions(lesson: number, n: number, options: AdvancedOption[]): AdvancedOption[] {
  const out = [...options]; let seed = lesson * 100 + n;
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const j = seed % (i + 1); [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const pic = (id: string, label: string, zhuyin?: string, artId?: string): AdvancedOption =>
  ({ id, label, zhuyin, artId });
const toneWords = [
  ['媽', 'ㄇㄚ', 'W11-01', 'bpmf-advanced/ma'], ['罵', 'ㄇㄚˋ', 'W11-02', 'bpmf-advanced/ma4'],
  ['湯', 'ㄊㄤ', 'W11-03', 'bpmf-advanced/tang'], ['燙', 'ㄊㄤˋ', 'W11-04', 'bpmf-advanced/tang4'],
  ['包', 'ㄅㄠ', 'W11-05', 'bpmf-advanced/bao'], ['抱', 'ㄅㄠˋ', 'W11-06', 'bpmf-advanced/bao4'],
  ['豬', 'ㄓㄨ', 'W11-07', 'bpmf-advanced/zhu'], ['柱', 'ㄓㄨˋ', 'W11-08', 'bpmf-advanced/zhu4'],
] as const;

type ToneWord = readonly [string, string, string, string | undefined];
const toneOf = (z: string) => z.endsWith('ˊ') ? 2 : z.endsWith('ˇ') ? 3 : z.endsWith('ˋ') ? 4 : 1;
function toneLevel(
  lesson: number, title: string, pairs: readonly (readonly [ToneWord, ToneWord])[],
  review: readonly ToneWord[] = [pairs[2][0], pairs[3][0]],
  reviewThirdOption = false,
): AdvancedLevel {
  const words = pairs.flatMap((pair) => [...pair]);
  const questions = words.map(([label, zhuyin, voice, art], i) => {
    const mate = pairs[Math.floor(i / 2)][i % 2 === 0 ? 1 : 0];
    const third = pairs[(Math.floor(i / 2) + 1) % pairs.length][i % 2];
    const opts = [pic(label, label, zhuyin, art), pic(mate[0], mate[0], mate[1], mate[3])];
    if (i >= 4) opts.push(pic(third[0], third[0], third[1], third[3]));
    return q(lesson, i + 1, lesson === 11 ? 'listen-picture' : 'listen-word', label, zhuyin, voice, opts, label);
  });
  // 複習題補足 10 題：選項含同組另一聲＋另一組同聲，三選一。
  for (const a of review) {
    const pairIndex = pairs.findIndex((pair) => pair.some((w) => w[0] === a[0]));
    const mate = pairs[pairIndex].find((w) => w[0] !== a[0])!;
    const sameTone = pairs[(pairIndex + 1) % pairs.length]
      .find((w) => toneOf(w[1]) === toneOf(a[1]))!;
    const opts = [pic(a[0], a[0], a[1], a[3]), pic(mate[0], mate[0], mate[1], mate[3])];
    if (reviewThirdOption) opts.push(pic(sameTone[0], sameTone[0], sameTone[1], sameTone[3]));
    questions.push(q(lesson, questions.length + 1,
      lesson === 11 ? 'listen-picture' : 'listen-word', a[0], a[1], a[2], opts, a[0]));
  }
  // 第 11–14 關錄音 25 支到齊（cw#998）＋詞圖齊，開 ready；15 關以後另開。
  return { id: `bpmf-${lesson}`, lesson, title, section: '聲調', ready: lesson <= 14, questions };
}

const blendRows: Record<number, [string, string, string, string[], string][]> = {
  // Mac 2027-01-02 23:20：爬／髮錄音沒過不再用，第 16 關改用巴趴媽發爸怕
  // （ㄅㄆㄇㄈ都有）；媽／發各出現兩次補足題數，怕圖 pa4。
  16: [['巴','ㄅㄚ','S16-01',['ㄅ','ㄚ'],'爸'],['趴','ㄆㄚ','S16-02',['ㄆ','ㄚ'],'怕'],['媽','ㄇㄚ','S16-03',['ㄇ','ㄚ'],'巴'],['發','ㄈㄚ','S16-04',['ㄈ','ㄚ'],'怕'],['爸','ㄅㄚˋ','W16-01',['ㄅ','ㄚˋ'],'巴'],['怕','ㄆㄚˋ','W16-02',['ㄆ','ㄚˋ'],'趴'],['媽','ㄇㄚ','W11-01',['ㄇ','ㄚ'],'爸'],['發','ㄈㄚ','S16-04',['ㄈ','ㄚ'],'巴']],
  17: [['搭','ㄉㄚ','S17-01',['ㄉ','ㄚ'],'大'],['他','ㄊㄚ','S17-02',['ㄊ','ㄚ'],'拿'],['拿','ㄋㄚ','S17-03',['ㄋ','ㄚ'],'拉'],['拉','ㄌㄚ','S17-04',['ㄌ','ㄚ'],'搭'],['大','ㄉㄚˋ','W17-01',['ㄉ','ㄚˋ'],'搭'],['他','ㄊㄚ','W17-02',['ㄊ','ㄚ'],'大'],['拿','ㄋㄚˊ','W17-03',['ㄋ','ㄚˊ'],'拉'],['辣','ㄌㄚˋ','W17-04',['ㄌ','ㄚˋ'],'大']],
  18: [['嘎','ㄍㄚ','S18-01',['ㄍ','ㄚ'],'哥'],['咖','ㄎㄚ','S18-02',['ㄎ','ㄚ'],'渴'],['哈','ㄏㄚ','S18-03',['ㄏ','ㄚ'],'喝'],['哥','ㄍㄜ','W18-01',['ㄍ','ㄜ'],'嘎'],['渴','ㄎㄜˇ','W18-02',['ㄎ','ㄜˇ'],'咖'],['喝','ㄏㄜ','W18-03',['ㄏ','ㄜ'],'哈'],['嘎','ㄍㄚ','S18-01',['ㄍ','ㄚ'],'哈'],['哈','ㄏㄚ','S18-03',['ㄏ','ㄚ'],'嘎']],
  19: [['知','ㄓ','SYM-ㄓ',['ㄓ'],'吃'],['吃','ㄔ','SYM-ㄔ',['ㄔ'],'詩'],['詩','ㄕ','SYM-ㄕ',['ㄕ'],'日'],['日','ㄖˋ','W19-04',['ㄖˋ'],'知'],['資','ㄗ','SYM-ㄗ',['ㄗ'],'次'],['次','ㄘˋ','W19-06',['ㄘˋ'],'思'],['思','ㄙ','SYM-ㄙ',['ㄙ'],'資'],['知','ㄓ','SYM-ㄓ',['ㄓ'],'日']],
};
/** 兩拼詞圖（已生成者）；缺圖字不掛 artId，音圖齊前該關不 ready。 */
const blendArt: Record<string, string> = {
  爸: 'bpmf-advanced/ba4', 怕: 'bpmf-advanced/pa4', 弟: 'bpmf-advanced/di4',
  兔: 'bpmf-advanced/tu4', 鹿: 'bpmf-advanced/lu4', 梨: 'bpmf-advanced/li2',
  他: 'bpmf-advanced/ta', 哥: 'bpmf-advanced/ge', 喝: 'bpmf-advanced/he',
  知: 'bpmf-advanced/zhi', 吃: 'bpmf-advanced/chi', 詩: 'bpmf-advanced/shi',
  日: 'bpmf-advanced/ri4', 資: 'bpmf-advanced/zi', 次: 'bpmf-advanced/ci4',
  思: 'bpmf-advanced/si',
};
function blendLevel(lesson: number, title: string): AdvancedLevel {
  const rows = blendRows[lesson];
  const questions = rows.map(([label, zhuyin, voice, blocks, other], i) =>
    q(lesson, i + 1, i % 3 === 2 ? 'listen-spelling' : 'blend-blocks', label, zhuyin, voice,
      [pic(label, label, zhuyin, blendArt[label]), pic(other, other, undefined, blendArt[other])], label, blocks));
  questions.push(q(lesson, 9, 'picture-spell', rows[4][0], rows[4][1], rows[4][2],
    [pic(rows[4][0], rows[4][0], rows[4][1], blendArt[rows[4][0]]),
     pic(rows[5][0], rows[5][0], rows[5][1], blendArt[rows[5][0]])], rows[4][0], rows[4][3]));
  questions.push(q(lesson, 10, 'listen-spelling', rows[0][0], rows[0][1], rows[0][2],
    [pic(rows[0][0], rows[0][0], rows[0][1], blendArt[rows[0][0]]),
     pic(rows[1][0], rows[1][0], rows[1][1], blendArt[rows[1][0]])], rows[0][0], rows[0][3]));
  return { id: `bpmf-${lesson}`, lesson, title, section: '兩塊拼', ready: false, questions };
}
function bossLevel(lesson: 15 | 20, source: AdvancedLevel[]): AdvancedLevel {
  // 備 12 題＝2 示範＋正式兩輪各 5 題；正式題每來源關都出題（3/3/2/2）。
  const demos = [source[0].questions[0], source[1].questions[0]];
  const formal = source.flatMap((l, li) =>
    l.questions.filter((x) => !x.demo).slice(li < 2 ? 0 : 2, li < 2 ? 3 : 4));
  const questions = [
    ...demos.map((x, i) => ({
      ...x, id: `bpmf-${lesson}-q${String(i + 1).padStart(2, '0')}`,
      kind: 'boss' as const, demo: true, round: undefined,
    })),
    ...formal.map((x, i) => ({
      ...x, id: `bpmf-${lesson}-q${String(i + 3).padStart(2, '0')}`,
      kind: 'boss' as const, demo: false, round: (i < 5 ? 1 : 2) as 1 | 2,
    })),
  ];
  return { id: `bpmf-${lesson}`, lesson, title: lesson === 15 ? '聲調小魔王' : '兩拼小魔王',
    section: lesson === 15 ? '聲調' : '兩塊拼', ready: false, questions };
}

// 第 11 關三組（湯／燙示範、包／抱、豬／柱），複習湯／抱／豬／燙補足 10 題，
// 正式題一聲與四聲各 4 題；不含媽／罵，不需 W11-01／W11-02 錄音。
const l11 = toneLevel(11, '一聲和四聲',
  [[toneWords[2],toneWords[3]],[toneWords[4],toneWords[5]],[toneWords[6],toneWords[7]]],
  [toneWords[2], toneWords[5], toneWords[6], toneWords[3]], true);
const l12 = toneLevel(12, '一聲和二聲', [[toneWords[0],['麻','ㄇㄚˊ','W12-01','bpmf-advanced/ma2']],[toneWords[2],['糖','ㄊㄤˊ','W12-02','bpmf-advanced/tang2']],[toneWords[4],['薄','ㄅㄠˊ','W12-03','bpmf-advanced/bao2']],[toneWords[6],['竹','ㄓㄨˊ','W12-04','bpmf-advanced/zhu2']]]);
const l13 = toneLevel(13, '一聲和三聲', [[toneWords[0],['馬','ㄇㄚˇ','W13-01','bpmf-advanced/ma3']],[toneWords[2],['躺','ㄊㄤˇ','W13-02','bpmf-advanced/tang3']],[toneWords[4],['寶','ㄅㄠˇ','W13-03','bpmf-advanced/bao3']],[toneWords[6],['煮','ㄓㄨˇ','W13-04','bpmf-advanced/zhu3']]]);
// 第 14 關四聲各 2 字：媽／抱／湯／燙／麻／糖／馬／躺（罵換抱，見檔頭裁定）。
const l14words = [toneWords[0], toneWords[5], toneWords[2], toneWords[3],
  ['麻','ㄇㄚˊ','W12-01','bpmf-advanced/ma2'],['糖','ㄊㄤˊ','W12-02','bpmf-advanced/tang2'],
  ['馬','ㄇㄚˇ','W13-01','bpmf-advanced/ma3'],['躺','ㄊㄤˇ','W13-02','bpmf-advanced/tang3']] as const;
const l14: AdvancedLevel = { id: 'bpmf-14', lesson: 14, title: '四聲綜合', section: '聲調', ready: true,
  questions: [...l14words.map(([label, zhuyin, voice], i) => {
    const tone = toneOf(zhuyin);
    return { ...q(14, i + 1, 'listen-tone', label, zhuyin, voice,
      [1, 2, 3, 4].filter((t) => t === tone || t === tone % 4 + 1)
        .map((t) => pic(String(t), `第${['一','二','三','四'][t - 1]}聲`)), String(tone)),
      followVoiceId: 'P06', toneNameVoiceId: `T14-0${tone}` };
  }),
  { ...q(14, 9, 'listen-tone', '包', 'ㄅㄠ', 'W11-05', [pic('1','第一聲'), pic('4','第四聲')], '1'),
    followVoiceId: 'P06', toneNameVoiceId: 'T14-01' },
  { ...q(14, 10, 'listen-tone', '豬', 'ㄓㄨ', 'W11-07', [pic('1','第一聲'), pic('2','第二聲')], '1'),
    followVoiceId: 'P06', toneNameVoiceId: 'T14-01' }] };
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

/** 語音 ID 對應錄音文字（老師錄音到齊後以文字查錄音索引；查不到不以 TTS 代替）。 */
export const ADVANCED_VOICE_TEXT: Record<string, string> = {
  P01: '聽一聽，是哪一個？', P02: '聽一聽，是第幾聲？', P03: '把兩個音拼起來，念念看。',
  P04: '聽一聽，拼的是哪一個？', P05: '看圖，把音拼出來。', P06: '跟著念一次。',
  'T14-01': '第一聲', 'T14-02': '第二聲', 'T14-03': '第三聲', 'T14-04': '第四聲',
};
for (const l of ADVANCED_LEVELS) for (const question of l.questions)
  if (!question.targetVoiceId.startsWith('SYM-'))
    ADVANCED_VOICE_TEXT[question.targetVoiceId] = question.target;

// S17-03 是ㄋㄚ一聲、W17-03 是拿ㄋㄚˊ，題目文字同為「拿」會查到同一支錄音；
// 照 Mac 2027-01-02 指示把 S17-03 的錄音文字改「ㄋㄚ」分開（題目顯示不變）。
ADVANCED_VOICE_TEXT['S17-03'] = 'ㄋㄚ';
