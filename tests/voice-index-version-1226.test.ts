// 看板 #1029：語音索引的版本號一課一個。
// 以前全站共用一個，換一句錄音，293 份索引全部跟著變。
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { voiceIndexVersion } from '../scripts/voice-index-version.mjs';

type Index = { version: string; files: Record<string, string>; warm: string[] };
const root = 'public/voice/';
const indexes = new Map<string, Index>(readdirSync(root).filter(d => existsSync(`${root}${d}/index.json`))
  .map(d => [d, JSON.parse(readFileSync(`${root}${d}/index.json`, 'utf8')) as Index]));
const cache = new Map<string, string>();
const real = (file: string) => {
  // 待錄音（pending-generation，如康軒二上498筆）音檔還沒產生：與 tools/check_voice.mjs
  // 產索引時一樣以 'missing' 計，錄音到齊後雜湊改變、版本號跟著變、索引必須重產。
  if (!cache.has(file)) cache.set(file, existsSync(root + file)
    ? createHash('sha256').update(readFileSync(root + file)).digest('hex') : 'missing');
  return cache.get(file)!;
};
const uses = (d: Index, file: string) => Object.values(d.files).includes(file) || d.warm.includes(file);
/** 假裝某個檔換了錄音（檔名不變），列出版本號會變的課 */
const changedBy = (file: string) => [...indexes].filter(([, d]) =>
  voiceIndexVersion(d, f => (f === file ? 'new-recording' : real(f))) !== d.version).map(([scope]) => scope);

it('現有每一課的版本號都是照自己的錄音算的', () => {
  expect(indexes.size).toBeGreaterThan(200);
  const wrong = [...indexes].filter(([, d]) => voiceIndexVersion(d, real) !== d.version).map(([scope]) => scope);
  expect(wrong).toEqual([]);
}, 60_000);      // 要讀全部錄音檔

it('改一課的錄音，只有那一課的版本號變', () => {
  const file = 'k1b-07/k1b-l07-story-01.mp3';
  expect([...indexes].filter(([, d]) => uses(d, file)).map(([s]) => s)).toEqual(['k1b-07']);
  expect(changedBy(file)).toEqual(['k1b-07']);
});

it('好幾課共用的錄音換掉，用到它的每一課都變，其他課不變', () => {
  const count = new Map<string, string[]>();
  for (const [scope, d] of indexes) for (const f of new Set([...Object.values(d.files), ...d.warm])) count.set(f, [...count.get(f) ?? [], scope]);
  const [file, scopes] = [...count].sort((a, b) => b[1].length - a[1].length)[0];
  expect(scopes.length).toBeGreaterThan(1);
  expect(scopes.length).toBeLessThan(indexes.size);
  expect(changedBy(file)).toEqual(scopes);
});

it('換了檔的課一定會變：每一課隨便換一支都算得出新版本', () => {
  const same: string[] = [];
  for (const [scope, d] of indexes) {
    const list = [...new Set([...Object.values(d.files), ...d.warm])];
    for (const file of [list[0], list[list.length >> 1], list[list.length - 1]]) {
      if (voiceIndexVersion(d, f => (f === file ? 'new-recording' : real(f))) === d.version) same.push(`${scope} ${file}`);
    }
  }
  expect(same).toEqual([]);
}, 60_000);

it('文字改指到別的檔、多一句、少一句，版本號都會變', () => {
  const d: Index = { version: '', files: { 拍手: 'a.mp3', 左手: 'b.mp3' }, warm: ['a.mp3'] };
  const base = voiceIndexVersion(d, f => f);
  expect(voiceIndexVersion({ ...d, files: { 拍手: 'b.mp3', 左手: 'a.mp3' } }, f => f)).not.toBe(base);
  expect(voiceIndexVersion({ ...d, files: { 拍手: 'a.mp3' } }, f => f)).not.toBe(base);
  expect(voiceIndexVersion({ ...d, files: { ...d.files, 右手: 'c.mp3' } }, f => f)).not.toBe(base);
  expect(voiceIndexVersion({ ...d, warm: [] }, f => f)).not.toBe(base);
});
