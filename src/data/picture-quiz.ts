import type { Lesson } from './types';
import { questionSequence } from './question-sequence';
import imageMemoryRows from './bpmf-image-memory.json';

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

export function pictureQuizQuestions(lesson: Lesson, groupIndex: number) {
  const chars = (lesson.groups[groupIndex] ?? [])
    .map(char => lesson.chars.find(item => item.char === char))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const questions = chars.flatMap(target => [
    { kind: 'pic-to-sym' as const, target },
    { kind: 'sym-to-pic' as const, target },
  ]);
  // #905：同一符號兩種題型不得相鄰（修前每符號連出兩次同例詞）；
  // 以符號為 prompt 重排，exact 以題型+符號去重。只剩 1 符號時兩題型相鄰為具名例外。
  return questionSequence(questions, (q) => `${q.kind}|${q.target.char}`, (q) => q.target.char);
}
