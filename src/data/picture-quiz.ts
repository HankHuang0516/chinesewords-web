import type { Lesson } from './types';

/** 與既有圖卡複習的進度索引一致；匯入的舊備份仍可讀。 */
export const PICTURE_QUIZ_FIRST_INDEX = 10;

/** 音檔標記之後是代表詞，例如「白鵝」。 */
export const repWord = (sayText: string): string => sayText.replace(/\[\[[^\]]*\]\]/g, '');

export function pictureQuizQuestions(lesson: Lesson, groupIndex: number) {
  const chars = (lesson.groups[groupIndex] ?? [])
    .map(char => lesson.chars.find(item => item.char === char))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  return chars.flatMap(target => [
    { kind: 'pic-to-sym' as const, target },
    { kind: 'sym-to-pic' as const, target },
  ]);
}
