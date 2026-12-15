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

export default defineConfig({
  define: { __FEEDBACK_FILES__: JSON.stringify(feedbackFiles) },
  plugins: [react()],
  base: '/AiHankApps/chinesewords/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
