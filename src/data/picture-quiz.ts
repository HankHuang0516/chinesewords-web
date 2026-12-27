import type { Lesson } from './types';
import type { PictureQuestionSnapshot, QuizMistakeInput } from '../progress/progress';
import { questionSequence } from './question-sequence';
import imageMemoryRows from './bpmf-image-memory.json';
import alike from './bpmf-alike.json';
import { seededShuffle } from '../components/TileBoard';

/** 與既有圖卡複習的進度索引一致；匯入的舊備份仍可讀。 */
export const PICTURE_QUIZ_FIRST_INDEX = 10;

/** 音檔標記之後是代表詞，例如「白鵝」。 */
export const repWord = (sayText: string): string => sayText.replace(/\[\[[^\]]*\]\]/g, '');

type ImageMemoryRow = { level: string; symbol: string; word: string; wordZhuyin: string[] };
const rows = imageMemoryRows as ImageMemoryRow[];

/** 例詞逐字完整注音（看板 #770：鴨子是ㄧㄚ ˙ㄗ，不是只念ㄚ）。 */
export const wordZhuyin = (word: string): string[] =>
  rows.find((row) => row.word === word)?.wordZhuyin ?? [];

/**
 * 干擾選項是否與目標衝突（看板 #770）：
 * 看圖找符號時，干擾符號若出現在目標例詞完整注音裡（如ㄧ在鴨子ㄧㄚ裡）就是第二個合理答案；
 * 符號找圖時，干擾例詞若含目標符號（如大象ㄉㄚˋ含ㄚ）也是第二個合理答案。兩種都排除。
 */
export function optionConflicts(targetSymbol: string, targetWord: string, otherSymbol: string, otherWord: string): boolean {
  return wordZhuyin(targetWord).some((syllable) => syllable.includes(otherSymbol))
    || wordZhuyin(otherWord).some((syllable) => syllable.includes(targetSymbol));
}

export function unambiguousOthers<T extends { char: string; say: string }>(chars: T[], target: T): T[] {
  return chars.filter((c) => c.char !== target.char
    && !optionConflicts(target.char, repWord(target.say), c.char, repWord(c.say)));
}

/** 符號的例詞；圖卡複習會補別關的符號，所以不只查這一關。 */
export const symbolWord = (char: string): string => rows.find((row) => row.symbol === char)?.word ?? '';

export type PictureChoice = { char: string; word: string; level: string };
const PICTURE_CHOICES = 3;
const soundAlike = (a: string, b: string) => alike.sound.some((g) => g.includes(a) && g.includes(b));
const lookAlike = (a: string, b: string) => alike.look.some((g) => g.includes(a) && g.includes(b));

/**
 * 一題的 3 個選項：先用這一組的符號，不夠才從前面學過的關卡補。
 * 補的不能是第二個合理答案，也不能跟答案念起來像、畫面像。
 */
export function pictureQuizOptions(lesson: Lesson, groupIndex: number, idx: number): PictureChoice[] {
  const questions = pictureQuizQuestions(lesson, groupIndex);
  const target = questions[idx]?.target;
  if (!target) return [];
  const seed = `${lesson.id}-${groupIndex}-${idx}`;
  const own = questions.filter((q) => q.kind === 'pic-to-sym').map((q) => q.target);
  const toChoice = (c: { char: string; say: string }): PictureChoice => ({ char: c.char, word: repWord(c.say), level: lesson.id });
  const answer = toChoice(target);
  const others = seededShuffle(unambiguousOthers(own, target), `picquiz-others-${seed}`).slice(0, PICTURE_CHOICES - 1).map(toChoice);
  const learned = rows.filter((row) => row.level < lesson.id
    && !optionConflicts(answer.char, answer.word, row.symbol, row.word)
    && !soundAlike(answer.char, row.symbol) && !lookAlike(answer.word, row.word));
  const fill = seededShuffle(learned, `picquiz-fill-${seed}`).slice(0, PICTURE_CHOICES - 1 - others.length)
    .map((row) => ({ char: row.symbol, word: row.word, level: row.level }));
  return seededShuffle([answer, ...others, ...fill], `picquiz-${seed}`);
}

// Before #905 the two kinds were emitted next to each other for each symbol.
function legacyPictureQuizQuestions(lesson: Lesson, groupIndex: number) {
  const chars = (lesson.groups[groupIndex] ?? [])
    .map(char => lesson.chars.find(item => item.char === char))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  return chars.flatMap(target => [
    { kind: 'pic-to-sym' as const, target },
    { kind: 'sym-to-pic' as const, target },
  ]);
}

export function pictureQuizQuestions(lesson: Lesson, groupIndex: number) {
  const questions = legacyPictureQuizQuestions(lesson, groupIndex);
  // #905：同一符號兩種題型不得相鄰（修前每符號連出兩次同例詞）；
  // 以符號為 prompt 重排，exact 以題型+符號去重。只剩 1 符號時兩題型相鄰為具名例外。
  return questionSequence(questions, (q) => `${q.kind}|${q.target.char}`, (q) => q.target.char);
}


/** Old backups have only an index. Never infer which order was used from a date:
 * a browser may still be running an older release. Show details only if both
 * known orders identify the same question, or a new record has its snapshot. */
export function pictureMistakeQuestion(lesson: Lesson, groupIndex: number, mistake: QuizMistakeInput): PictureQuestionSnapshot | undefined {
  const saved = mistake.pictureQuestion;
  if (saved !== undefined) {
    if (saved && (saved.kind === 'pic-to-sym' || saved.kind === 'sym-to-pic')
      && typeof saved.targetSymbol === 'string' && saved.targetSymbol.trim()
      && typeof saved.targetWord === 'string' && saved.targetWord.trim()
      && typeof saved.choseLabel === 'string' && saved.choseLabel.trim()
      && saved.targetSymbol !== mistake.chose) return saved;
    return undefined;
  }
  const current = pictureQuizQuestions(lesson, groupIndex)[mistake.itemIndex];
  const old = legacyPictureQuizQuestions(lesson, groupIndex)[mistake.itemIndex];
  if (!current || !old || current.kind !== old.kind || current.target.char !== old.target.char
    || current.target.char === mistake.chose) return undefined;
  return {
    kind: current.kind, targetSymbol: current.target.char, targetWord: repWord(current.target.say),
    choseLabel: current.kind === 'pic-to-sym' ? mistake.chose : symbolWord(mistake.chose) || mistake.chose,
  };
}
