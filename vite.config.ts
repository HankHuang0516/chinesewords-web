import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { voiceIndexAssets } from './build/voice-index-assets';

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


// 看板 #198：og.png 放打包結果最外層（vite base 底下），og:image 指 %BASE_URL%og.png 展開版本路徑 /AiHankApps/<app>/b/<版本>/og.png。
let ogOutDir = 'dist';
const ogStablePlugin = {
  name: 'og-stable',
  apply: 'build' as const,
  configResolved(config: { build: { outDir: string } }) { ogOutDir = config.build.outDir; },
  closeBundle() {
    copyFileSync(
      fileURLToPath(new URL('./public/icons/pwa-512.png', import.meta.url)),
      `${ogOutDir}/og.png`,
    );
  },
};

export default defineConfig({
  define: { __ART_FILES__: JSON.stringify(artFiles) },
  plugins: [react(), ogStablePlugin, voiceIndexAssets()],
  base: '/AiHankApps/chinesewords/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
