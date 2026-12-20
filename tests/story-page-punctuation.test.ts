import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { storyArtId } from '../src/art/Art';

type StoryPage = { text: string; ruby: { c: string; z?: string | null }[] };
type ArtEntry = { id: string; path: string; art: string };
type VoiceEntry = { text: string; file: string };
const json = <T,>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const art = json<{ entries: ArtEntry[] }>('docs/art/manifest.json').entries;
const voice = readdirSync('docs/voice').filter(path => /^manifest(?:-\d+)?\.json$/.test(path))
  .flatMap(path => json<{ entries: VoiceEntry[] }>(`docs/voice/${path}`).entries);

describe('故事書頁面標點與素材', () => {
  it.each(['hanlin-g2-a-l01', 'hanlin-g2-a-l02', 'hanlin-g2-a-l04', 'nani-g3-b-l06'])('%s 第 3、4 頁文字與素材一致', id => {
    const { story } = json<{ story: { title: string; pages: StoryPage[] } }>(`public/content/${id}.json`);
    expect(story.pages).toHaveLength(5);
    expect(story.pages[2].text).toMatch(/」$/u);
    expect(story.pages[3].text).not.toMatch(/^[」』]/u);
    const { files } = json<{ files: Record<string, string> }>(`public/voice/${id}/index.json`);
    for (const i of [2, 3]) {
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
