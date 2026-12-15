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

const uiDir = fileURLToPath(new URL('./public/art/ui/', import.meta.url));
const optionalUi = ['party', 'book', 'puzzle', 'eye', 'finger-up', 'home'].filter(name =>
  existsSync(`${uiDir}${name}.webp`));

// 這一版打包的時間（台灣時間，例：12/15 18:05）。首頁最下面和關於頁會顯示，一眼看得出是不是最新版。
const buildParts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  .formatToParts(new Date()).map((part) => [part.type, part.value]));
const buildTime = `${buildParts.month}/${buildParts.day} ${buildParts.hour}:${buildParts.minute}`;

export default defineConfig({
  define: { __FEEDBACK_FILES__: JSON.stringify(feedbackFiles), __OPTIONAL_UI__: JSON.stringify(optionalUi), __BUILD_TIME__: JSON.stringify(buildTime) },
  plugins: [react()],
  base: '/AiHankApps/bpmf/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
