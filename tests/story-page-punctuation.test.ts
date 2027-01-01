import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { storyArtId } from '../src/art/Art';
import { readJsonShared } from '../scripts/shared-data.mjs';

type StoryPage = { text: string; ruby: { c: string; z?: string | null }[] };
type ArtEntry = { id: string; path: string; art: string };
type VoiceEntry = { text: string; file: string };
const json = <T,>(path: string) => readJsonShared(path) as T;
const art = json<{ entries: ArtEntry[] }>('docs/art/manifest.json').entries;
const voice = readdirSync('docs/voice').filter(path => /^manifest(?:-\d+)?\.json$/.test(path))
  .flatMap(path => json<{ entries: VoiceEntry[] }>(`docs/voice/${path}`).entries);

describe('故事書頁面標點與素材', () => {
  it.each([
    ['hanlin-g2-a-l01', 4],
    ['hanlin-g2-a-l02', 4],
    ['hanlin-g2-a-l04', 4],
    ['nani-g3-b-l06', 4],
    ['nani-g3-b-l03', 3],
    ['nani-g3-b-l04', 2],
    ['hanlin-g2-b-l03', 3],
    ['hanlin-g4-a-l01', 4],
  ] as const)('%s 翻到第 %i 頁時，前後頁的標點與素材一致', (id, nextPage) => {
    const before = nextPage - 2;
    const after = nextPage - 1;
    const { story } = json<{ story: { title: string; pages: StoryPage[] } }>(`public/content/${id}.json`);
    expect(story.pages).toHaveLength(5);
    expect(story.pages[before].text).toMatch(/」$/u);
    expect(story.pages[after].text).not.toMatch(/^[」』]/u);
    const { files } = json<{ files: Record<string, string> }>(`public/voice/${id}/index.json`);
    for (const i of [before, after]) {
      const { text, ruby } = story.pages[i];
      expect(ruby.map(x => x.c).join('')).toBe(text);
      const artId = storyArtId(id, story.title, i, text);
      const image = `public/art/${artId}.webp`;
      expect(art.filter(x => x.id === artId)).toEqual([expect.objectContaining({
        path: image,
        art: `故事《${story.title}》第${i + 1}頁：${text}`,
      })]);
      expect(existsSync(image)).toBe(true);
      const recording = `${id}/${id}-story-0${i + 1}.mp3`;
      expect(files[text]).toBe(recording);
      expect(voice.filter(x => x.file === `public/voice/${recording}`)).toEqual([
        expect.objectContaining({ text }),
      ]);
      expect(existsSync(`public/voice/${recording}`)).toBe(true);
    }
  });
});

// 來源檔（data/expansion）畫面看不到，但重做教材時會拿來用：故事要跟正式內容一字不差，標點也不可以疊在一起。
describe('來源檔的故事與標點（12/27）', () => {
  type Source = { id?: string; text?: string; title?: string; pages?: (string | { text: string })[]; story?: Source };
  const files = readdirSync('data/expansion', { recursive: true }).map(String).filter(f => f.endsWith('.json'))
    .map(f => [f, json<unknown>(`data/expansion/${f}`)] as const);
  const strings = (v: unknown): string[] => typeof v === 'string' ? [v]
    : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
  const doubled = /[，、；：。][，、；：。]/u;
  // 上下引號要成對、同一種不可以套在自己裡面
  const quotes = (s: string) => {
    let open = 0;
    for (const c of s) {
      if (c === '「') open += 1;
      if (c === '」') open -= 1;
      if (open < 0 || open > 1) return false;
    }
    return open === 0;
  };

  it('標點檢查抓得到「，。」「，，」和少一個下引號', () => {
    expect(doubled.test('我吃了麵包因為肚子餓，。')).toBe(true);
    expect(doubled.test('我還帶了，另外，，一把雨傘。')).toBe(true);
    expect(quotes('牠說：「別擔心，牠又說：「如果想一想，就能證明。」')).toBe(false);
    expect(quotes('牠說：「別擔心。」牠又說：「想一想。」')).toBe(true);
  });

  it('全部來源檔沒有疊在一起的標點', () => {
    expect(files.length).toBeGreaterThan(20);
    expect(files.flatMap(([f, d]) => strings(d).filter(s => doubled.test(s)).map(s => `${f}：${s}`))).toEqual([]);
  });

  it('來源檔的故事跟正式內容一樣，引號成對', () => {
    const wrong: string[] = [];
    let checked = 0;
    // 未開放冊（in-progress／not-started）正式內容還沒產出：只查來源故事引號成對，
    // 不跟不存在的正式檔比；已開放冊缺正式檔照樣算錯，不放行。
    const bookStatus = new Map<string, string>();
    for (const b of json<{ books: { status: string; expectedLessonIds?: string[] | null }[] }>('data/expansion/books.json').books) {
      for (const id of b.expectedLessonIds ?? []) bookStatus.set(id, b.status);
    }
    for (const [f, data] of files) {
      const { lessons, ...own } = data as Source & { lessons?: Source[] | Record<string, Source> };
      const list: [string, Source][] = Array.isArray(lessons) ? lessons.map(l => [l.id ?? '', l]) : Object.entries(lessons ?? {});
      if (own.id) list.push([own.id, own]);
      for (const [id, l] of list) {
        const story = l.story ?? l;
        if (!story.pages && (!l.story || story.text === undefined)) continue;
        if (!existsSync(`public/content/${id}.json`)) {
          const status = bookStatus.get(id);
          const sourceText = story.pages ? story.pages.map(p => typeof p === 'string' ? p : p.text).join('') : story.text ?? '';
          if ((status !== 'in-progress' && status !== 'not-started') || !quotes(sourceText)) wrong.push(`${f} ${id}`);
          checked += 1;
          continue;
        }
        const pages = json<{ story: { pages: StoryPage[] } }>(`public/content/${id}.json`).story.pages.map(p => p.text);
        const same = story.pages ? JSON.stringify(story.pages.map(p => typeof p === 'string' ? p : p.text)) === JSON.stringify(pages)
          : story.text === pages.join('');
        if (!same || !quotes(pages.join(''))) wrong.push(`${f} ${id}`);
        checked += 1;
      }
    }
    expect(wrong).toEqual([]);
    expect(checked).toBeGreaterThan(110);
  });
});
