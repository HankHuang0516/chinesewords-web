// 看板 #1060：選錯字的單字錄音用「字（注音）」登記在共用索引；讀音一樣的借別課老師字卡。
// 上千支，不可以排進開課就下載的名單；進到那一題才抓那題的選項（實際支數由 e2e/board1060-card-preload.spec.ts 量）。
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { wrongCardProblems } from '../scripts/voice-mapping-guard.mjs';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import { wrongCardRecordingTexts, wrongCardTarget } from '../src/speech/wrong-cards';

const { entries } = loadVoiceManifest('.');
const { cards } = JSON.parse(readFileSync('docs/voice/wrong-card-borrow.json', 'utf8')) as { cards: Record<string, string> };
const common = JSON.parse(readFileSync('public/voice/common/index.json', 'utf8')) as { files: Record<string, string>; warm: string[] };
const teacher = new Set(readFileSync('docs/voice/teacher-files-20261225.txt', 'utf8').split('\n').map(s => s.trim()));
const isCard = (key: string) => /^[\u4e00-\u9fff]（.+）$/.test(key);

it('借用的字卡：讀音對得上、都是老師錄音、都登記在共用索引', () => {
  expect(Object.keys(cards).length).toBeGreaterThan(200);
  expect(wrongCardProblems(entries, cards)).toEqual([]);
  for (const [key, file] of Object.entries(cards)) {
    expect(common.files[key], key).toBeTruthy();
    expect(teacher.has(file), file).toBe(true);
  }
});

it('單字錄音不在預先下載名單裡（開課 0 支）', () => {
  const cardFiles = Object.entries(common.files).filter(([key]) => isCard(key)).map(([, file]) => file);
  expect(cardFiles.length).toBeGreaterThan(200);
  expect(common.warm.filter(file => cardFiles.includes(file))).toEqual([]);
});

it('負控：讀音不同、不是字卡、標音寫錯都會被抓到', () => {
  const char = { id: 'a-char-01', kind: 'char', text: '長，長大的長', zhuyin: 'ㄓㄤˇ， ㄓㄤˇ ㄉㄚˋ ˙ㄉㄜ ㄓㄤˇ', lesson: 'k1-01', file: 'public/voice/k1-01/a-char-01.mp3' };
  const word = { ...char, id: 'a-word-01', kind: 'word', text: '長大', zhuyin: 'ㄓㄤˇ ㄉㄚˋ', file: 'public/voice/k1-01/a-word-01.mp3' };
  expect(wrongCardProblems([char], { '長（ㄓㄤˇ）': 'k1-01/a-char-01.mp3' })).toEqual([]);
  expect(wrongCardProblems([char], { '長（ㄔㄤˊ）': 'k1-01/a-char-01.mp3' })).toHaveLength(1);
  expect(wrongCardProblems([word], { '長（ㄓㄤˇ）': 'k1-01/a-word-01.mp3' })).toHaveLength(1);
  expect(wrongCardProblems([], { '長（ㄓㄤˇ）': 'k1-01/a-char-01.mp3' })).toHaveLength(1);
  const card = { id: 'common-card-9577-1', kind: 'card', text: '長（ㄔㄤˊ）', zhuyin: 'ㄔㄤˊ', lesson: 'common', file: 'public/voice/common/common-card-9577-1.mp3' };
  expect(wrongCardProblems([card], {})).toEqual([]);
  expect(wrongCardProblems([{ ...card, zhuyin: 'ㄓㄤˇ' }], {})).toHaveLength(1);
});

it('進題先抓的跟放錯時念的是同一支：都照畫面注音找', () => {
  const chars = [{ char: '長', zhuyin: 'ㄓㄤˇ', say: '長，長大的長' }];
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '長', 'ㄔㄤˊ'))).toEqual(['長（ㄔㄤˊ）']);
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '長', 'ㄓㄤˇ'))).toEqual(['長（ㄓㄤˇ）', '長，長大的長']);
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '短', null))).toEqual([]);
});

it('say 實際讀音與字卡注音不同：不播 say（k1-06 長ㄓㄤˇ／好長ㄔㄤˊ，muse-15 退回）', () => {
  const lesson = JSON.parse(readFileSync('public/content/k1-06.json', 'utf8')) as { chars: Parameters<typeof wrongCardTarget>[0] };
  // 牌面ㄓㄤˇ：say「長，好長的長」實際讀ㄔㄤˊ，不得列候選，只找同讀音 key。
  expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, '長', 'ㄓㄤˇ'))).toEqual(['長（ㄓㄤˇ）']);
  // 牌面ㄔㄤˊ：say 讀音相符，可播。
  expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, '長', 'ㄔㄤˊ')))
    .toEqual(['長（ㄔㄤˊ）', '長，好長的長']);
});

it('多音字 say 讀音查不到（say 詞不在 words）：不播 say，不退回字卡注音', () => {
  const chars = [{
    char: '化', zhuyin: 'ㄏㄨㄚˋ', say: '化，慢化的化',
    words: [{ w: '變化', ruby: [{ c: '變', z: 'ㄅㄧㄢˋ' }, { c: '化', z: 'ㄏㄨㄚˋ' }] }],
    otherReadings: [['ㄏㄨㄚ', ['化緣']]] as [string, string[]][],
  }];
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '化', 'ㄏㄨㄚˋ'))).toEqual(['化（ㄏㄨㄚˋ）']);
});
