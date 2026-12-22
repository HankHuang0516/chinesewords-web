import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const feedbackDir = fileURLToPath(new URL('./public/audio/feedback/', import.meta.url));
const feedbackFiles = existsSync(feedbackDir)
  ? readdirSync(feedbackDir, { withFileTypes: true })
      .filter(entry => entry.isFile() && /^(wrong|correct|complete)-0[1-6]\.mp3$/.test(entry.name))
      .map(entry => entry.name).sort()
  : [];

const uiDir = fileURLToPath(new URL('./public/art/ui/', import.meta.url));
const optionalUi = ['party', 'book', 'puzzle', 'eye', 'finger-up', 'home'].filter(name =>
  existsSync(`${uiDir}${name}.webp`));

// 這一版打包的時間（台灣時間，例：12/15 18:05）。首頁最下面和關於頁會顯示，一眼看得出是不是最新版。
const buildParts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  .formatToParts(new Date()).map((part) => [part.type, part.value]));
const buildTime = `${buildParts.month}/${buildParts.day} ${buildParts.hour}:${buildParts.minute}`;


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

// 看板 #431：預覽伺服器沒有 kids-events 後端（正式站 EClaw #5934 才有）。
// App 啟動送 app_open 會拿 404，瀏覽器記一筆「Failed to load resource」
// console 錯誤；部署快檢（audit-overflow.cjs 全量模式 console 錯誤即紅）
// 因此 PR #328 CI 紅（run 50605110526，本地 vitest／tsc／build 全過，
// 溢出 0 筆，只剩每尺寸 1 筆 404 console 錯誤）。只在 vite preview 把
// 這個端點 stub 回 204（行為與正式後端收下事件一致）：不改 App 行為、
// 不放寬稽核；正式站與 dev 伺服器不受影響。
const kidsEventsPreviewStub: Plugin = {
  name: 'kids-events-preview-stub',
  apply: 'serve',
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.method === 'POST' && req.url?.startsWith('/api/aihankapps/kids-events/')) {
        res.statusCode = 204;
        res.end();
        return;
      }
      next();
    });
  },
};

// Prevent the opt-in build from being mistaken for a legacy release artifact.
let sharedMediaBuild: { base: string; build: string; production: boolean } | undefined;
const sharedMediaMarker: Plugin = {
  name: 'shared-media-marker',
  apply: 'build',
  configResolved(config) {
    sharedMediaBuild = undefined;
    const flag = config.env.VITE_CW_SHARED_MEDIA;
    if (!flag || flag === '0') return;
    if (flag !== '1' && flag !== 'production') throw new Error('Invalid VITE_CW_SHARED_MEDIA mode');
    const match = /^\/AiHankApps\/bpmf\/b\/([A-Za-z0-9][A-Za-z0-9_-]{0,63})\/$/.exec(config.base);
    if (!match) throw new Error('Shared media requires a versioned BPMF release base');
    sharedMediaBuild = { base: config.base, build: match[1], production: flag === 'production' };
  },
  generateBundle() {
    if (!sharedMediaBuild) return;
    const { base, build, production } = sharedMediaBuild;
    const marker = production ? { version: 2, app: 'bpmf', build, base, mode: 'shared', audience: 'production' }
      : { version: 1, app: 'bpmf', base };
    this.emitFile({
      type: 'asset',
      fileName: 'cw-shared-media-enabled.txt',
      source: JSON.stringify(marker) + '\n',
    });
  },
};

export default defineConfig({
  define: { __FEEDBACK_FILES__: JSON.stringify(feedbackFiles), __OPTIONAL_UI__: JSON.stringify(optionalUi), __BUILD_TIME__: JSON.stringify(buildTime) },
  plugins: [react(), ogStablePlugin, kidsEventsPreviewStub, sharedMediaMarker],
  base: '/AiHankApps/bpmf/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
