import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const feedbackDir = fileURLToPath(new URL('./public/audio/feedback/', import.meta.url));
const feedbackFiles = existsSync(feedbackDir)
  ? readdirSync(feedbackDir, { withFileTypes: true })
      .filter(entry => entry.isFile() && /^(wrong|correct|complete)-0[1-6]\.mp3$/.test(entry.name))
      .map(entry => entry.name).sort()
  : [];

const artRoot = fileURLToPath(new URL('./public/art/', import.meta.url));
function collectArt(dir: string, prefix = ''): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const id = prefix + entry.name;
    if (entry.isDirectory()) return collectArt(dir + entry.name + '/', id + '/');
    return entry.isFile() && id.endsWith('.webp') ? [id.slice(0, -5)] : [];
  });
}
const artFiles = collectArt(artRoot).sort();

export default defineConfig({
  define: { __FEEDBACK_FILES__: JSON.stringify(feedbackFiles), __ART_FILES__: JSON.stringify(artFiles) },
  plugins: [react()],
  base: '/AiHankApps/chinesewords/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
