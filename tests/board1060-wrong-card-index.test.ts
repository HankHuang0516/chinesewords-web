// 看板 #1060：選錯字的單字錄音用「字（注音）」登記在共用索引；讀音一樣的借別課老師字卡。
// 上千支，不可以排進開課就下載的名單；進到那一題才抓那題的選項（實際支數由 e2e/board1060-card-preload.spec.ts 量）。
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { wrongCardProblems } from '../scripts/voice-mapping-guard.mjs';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { manifestSayReading, sayReadingAudit } from '../scripts/board1060-say-readings.mjs';
import sayExceptions from '../src/speech/say-reading-exceptions.json';
import { wrongCardRecordingTexts, wrongCardTarget } from '../src/speech/wrong-cards';

const { entries } = loadVoiceManifest('.');
const { cards } = JSON.parse(readFileSync('docs/voice/wrong-card-borrow.json', 'utf8')) as { cards: Record<string, string> };
const common = JSON.parse(readFileSync('public/voice/common/index.json', 'utf8')) as { files: Record<string, string>; warm: string[] };
const teacher = new Set(readFileSync('docs/voice/teacher-files-20261225.txt', 'utf8').split('\n').map(s => s.trim()));
const isCard = (key: string) => /^[\u4e00-\u9fff]?（.+）$/.test(key);

it('借用的字卡：讀音對得上、都是老師錄音、都登記在共用索引', () => {
  expect(Object.keys(cards).length).toBeGreaterThan(200);
  expect(wrongCardProblems(entries, cards)).toEqual([]);
  for (const [key, file] of Object.entries(cards)) {
    expect(common.files[key], key).toBeTruthy();
    expect(teacher.has(file), file).toBe(true);
  }
});

it('同音字共用的單字：檔案在、是老師錄音、注音寫對、都登記在共用索引', () => {
  const shared = (entries as { kind: string; text: string; zhuyin: string; file: string }[]).filter((e) => e.kind === 'card' && e.text.startsWith('（'));
  expect(shared.length).toBeGreaterThanOrEqual(142);
  expect(new Set(shared.map((e) => e.zhuyin)).size).toBe(shared.length);
  for (const e of shared) {
    const file = e.file.slice('public/voice/'.length);
    expect(e.text).toBe(`（${e.zhuyin}）`);
    expect(common.files[e.text], e.text).toBe(file);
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
  expect(wrongCardProblems([{ ...card, text: '（ㄔㄤˊ）' }], {})).toEqual([]);
  expect(wrongCardProblems([{ ...card, text: '（ㄔㄤ）' }], {})).toHaveLength(1);
});

it('進題先抓的跟放錯時念的是同一支：都照畫面注音找', () => {
  const chars = [{ char: '長', zhuyin: 'ㄓㄤˇ', say: '長，長大的長' }];
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '長', 'ㄔㄤˊ'))).toEqual(['長（ㄔㄤˊ）', '（ㄔㄤˊ）']);
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '長', 'ㄓㄤˇ'))).toEqual(['長（ㄓㄤˇ）', '長，長大的長', '（ㄓㄤˇ）']);
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '短', null))).toEqual([]);
});

it('say 實際讀音與字卡注音不同：不播 say（k1-06 長ㄓㄤˇ／好長ㄔㄤˊ，muse-15 退回）', () => {
  const lesson = JSON.parse(readFileSync('public/content/k1-06.json', 'utf8')) as { chars: Parameters<typeof wrongCardTarget>[0] };
  // 牌面ㄓㄤˇ：say「長，好長的長」實際讀ㄔㄤˊ，不得列候選，只找同讀音 key。
  expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, '長', 'ㄓㄤˇ'))).toEqual(['長（ㄓㄤˇ）', '（ㄓㄤˇ）']);
  // 牌面ㄔㄤˊ：say 讀音相符，可播。
  expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, '長', 'ㄔㄤˊ')))
    .toEqual(['長（ㄔㄤˊ）', '長，好長的長', '（ㄔㄤˊ）']);
});

it('多音字 say 讀音查不到（say 詞不在 words）：不播 say，不退回字卡注音', () => {
  const chars = [{
    char: '化', zhuyin: 'ㄏㄨㄚˋ', say: '化，慢化的化',
    words: [{ w: '變化', ruby: [{ c: '變', z: 'ㄅㄧㄢˋ' }, { c: '化', z: 'ㄏㄨㄚˋ' }] }],
    otherReadings: [['ㄏㄨㄚ', ['化緣']]] as [string, string[]][],
  }];
  expect(wrongCardRecordingTexts(wrongCardTarget(chars, '化', 'ㄏㄨㄚˋ'))).toEqual(['化（ㄏㄨㄚˋ）', '（ㄏㄨㄚˋ）']);
});

it('牌面讀音與錄音首尾標音衝突：不播 say（Dot 複審四筆負控）', () => {
  // say 判定不能只看例詞 ruby：錄音 manifest 首尾單字標音與牌面不同時，
  // 播 say 就是錯讀音，只找同讀音「字（注音）」key，找不到只播重試詞。
  const cases = [
    // [課, 字, 牌面注音（衝突，不播 say）, say, 錄音首尾標音（相符可播）]
    // cw#634 已把標音／say／錄音改到同音：牌面另一讀音不播 say，
    // say 讀音牌面才播。修前（3a32666e）蝦ㄏㄚˊ仍列衝突 say，本案失敗。
    ['hanlin-g2-a-l04', '蝦', 'ㄒㄧㄚ', '蝦，蝦蟆的蝦', 'ㄏㄚˊ'],
    ['hanlin-g1-b-l09', '覺', 'ㄐㄧㄠˋ', '覺，覺得的覺', 'ㄐㄩㄝˊ'],
    ['nani-g2-a-l05', '種', 'ㄓㄨㄥˋ', '種，種子的種', 'ㄓㄨㄥˇ'],
    ['nani-g2-b-l10', '切', 'ㄑㄧㄝ', '切，一切的切', 'ㄑㄧㄝˋ'],
  ] as const;
  for (const [lessonId, char, tileZhuyin, say, recordingZhuyin] of cases) {
    const lesson = JSON.parse(readFileSync(`public/content/${lessonId}.json`, 'utf8')) as { chars: Parameters<typeof wrongCardTarget>[0] };
    expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, char, tileZhuyin)), `${lessonId} ${char}${tileZhuyin}`)
      .toEqual([`${char}（${tileZhuyin}）`, `（${tileZhuyin}）`]);
    expect(wrongCardRecordingTexts(wrongCardTarget(lesson.chars, char, recordingZhuyin)), `${lessonId} ${char}${recordingZhuyin}`)
      .toEqual([`${char}（${recordingZhuyin}）`, say, `（${recordingZhuyin}）`]);
  }
});

it('manifest 首尾標音判定：例詞讀音不同照首尾，首尾不一致無法確認', () => {
  // Dot 四筆修前 manifest：首尾標音與例詞 ruby 不同，判定照首尾。
  expect(manifestSayReading('蝦', '蝦，蝦蟆的蝦', 'ㄒㄧㄚ， ㄏㄚˊ ˙ㄇㄚ ˙ㄉㄜ ㄒㄧㄚ')).toBe('ㄒㄧㄚ');
  expect(manifestSayReading('覺', '覺，覺得的覺', 'ㄐㄧㄠˋ， ㄐㄩㄝˊ ˙ㄉㄜ ˙ㄉㄜ ㄐㄧㄠˋ')).toBe('ㄐㄧㄠˋ');
  expect(manifestSayReading('種', '種，種花的種', 'ㄓㄨㄥˇ， ㄓㄨㄥˋ ㄏㄨㄚ ˙ㄉㄜ ㄓㄨㄥˇ')).toBe('ㄓㄨㄥˇ');
  expect(manifestSayReading('切', '切，一切的切', 'ㄑㄧㄝ， ㄧ ㄑㄧㄝˋ ˙ㄉㄜ ㄑㄧㄝ')).toBe('ㄑㄧㄝ');
  expect(manifestSayReading('蝦', '蝦，蝦蟆的蝦', 'ㄏㄚˊ， ㄏㄚˊ ˙ㄇㄚ ˙ㄉㄜ ㄒㄧㄚ')).toBeUndefined();
});

it('say 讀音全量對帳：manifest 首尾標音逐筆排除衝突，未解釋 0', () => {
  const audit = sayReadingAudit('.') as {
    total: number; agree: number;
    conflicts: unknown[]; unknown: unknown[];
    exceptions: Record<string, string | null>;
  };
  expect(audit.total).toBe(audit.agree + audit.conflicts.length + audit.unknown.length);
  expect(audit.total).toBeGreaterThan(4000);
  // runtime 例外表必須與全量掃描一致，資料更新沒重產就紅。
  expect(sayExceptions).toEqual(audit.exceptions);
});
