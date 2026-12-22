import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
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

const voiceRoot = fileURLToPath(new URL('./public/voice/', import.meta.url));
const sharedVoiceScopes = (existsSync(voiceRoot) ? readdirSync(voiceRoot, { withFileTypes: true }) : [])
  .filter(entry => entry.isDirectory() && existsSync(`${voiceRoot}${entry.name}/index.json`))
  .map(entry => entry.name).sort();

let localSharedMediaBase: string | undefined;
const localSharedMediaMarker: Plugin = {
  name: 'local-shared-media-marker',
  apply: 'build',
  configResolved(config) {
    localSharedMediaBase = undefined;
    if (config.env.VITE_CW_SHARED_MEDIA !== '1') return;
    if (!/^\/AiHankApps\/chinesewords\/b\/[A-Za-z0-9][A-Za-z0-9_-]{0,63}\/$/.test(config.base)) {
      throw new Error('Shared media requires a versioned elementary preview base');
    }
    localSharedMediaBase = config.base;
  },
  generateBundle() {
    if (!localSharedMediaBase) return;
    this.emitFile({type:'asset', fileName:'cw-shared-media-enabled.txt',
      source: JSON.stringify({version:1, app:'chinesewords', base:localSharedMediaBase}) + '\n'});
    this.emitFile({type:'asset', fileName:'cw-shared-media-voice-scopes.json',
      source: JSON.stringify(sharedVoiceScopes) + '\n'});
  },
};

export default defineConfig({
  define: { __ART_FILES__: JSON.stringify(artFiles), __SHARED_VOICE_SCOPES__: JSON.stringify(sharedVoiceScopes) },
  plugins: [react(), ogStablePlugin, voiceIndexAssets(), localSharedMediaMarker],
  base: '/AiHankApps/chinesewords/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
