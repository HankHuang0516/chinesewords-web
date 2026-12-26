import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { bookLessons } from '../src/exam-review/review';
import { ExamRangeSettings, ExamReview } from '../src/screens/ExamReview';
import indexJson from '../public/content/index.json';
import type { LessonIndex } from '../src/data/types';

vi.mock('../src/art/Art', async (io) => ({ ...await io<typeof import('../src/art/Art')>(), Art: () => null, ArtStars: () => null, ScreenBg: () => null }));
const index = indexJson as unknown as LessonIndex;
const names = '一二三四五六';

/** 畫面剛打開（康軒版、一年級上）時的 12 顆年級學期鈕 */
const chips = (el: React.ReactElement) => [...new JSDOM(renderToStaticMarkup(el)).window.document
  .querySelectorAll<HTMLButtonElement>('[aria-label="選年級學期"] button')];

describe('總複習選年級：這版沒有的先寫「這版還沒有」，不用按了才知道', () => {
  beforeAll(() => { vi.stubGlobal('localStorage', new JSDOM('', { url: 'https://example.test/' }).window.localStorage); });
  const expected = [1, 2, 3, 4, 5, 6].flatMap((g) => (['上', '下'] as const).map((t) => {
    const has = bookLessons(index, 'kangxuan', g, t).some((l) => l.ready && l.file);
    return `${names[g - 1]}年級${t}${has ? '' : ' 這版還沒有'}`;
  }));
  it.each([
    ['總複習', () => React.createElement(ExamReview, { index, onBack: () => {}, readSession: () => null, saveSession: () => true })],
    ['家長頁考試範圍', () => React.createElement(ExamRangeSettings, { index })],
  ])('%s：12 顆都在、都能按，標示跟教材對得上', (_name, el) => {
    const all = chips(el());
    expect(all.map((b) => b.textContent)).toEqual(expected);
    expect(expected.filter((t) => t.includes('還沒有')).length).toBeGreaterThan(0);
    expect(all.every((b) => !b.disabled)).toBe(true);
    expect(all.map((b) => b.classList.contains('exam-chip-missing'))).toEqual(expected.map((t) => t.includes('還沒有')));
  });
});

it('首頁課卡：白底畫在彩色框裡面，卡片本身透明，兩角不露白', () => {
  const css = readFileSync('src/screens/r3-home.css', 'utf8');
  expect(css).toContain('#root .home.screen .lesson-card { background-color: transparent !important; }');
  expect(css).toMatch(/\.lesson-card::before \{[^}]*background: var\(--card\); clip-path: inset\([\d.]+% round [\d.]+% \/ [\d.]+%\)/);
});
