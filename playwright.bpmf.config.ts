import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const baseURL = 'http://localhost:4173/AiHankApps/bpmf/';
export default defineConfig({
  ...base,
  testMatch: ['zhuyin-border.spec.ts', 'bpmf-picture-quiz-history.spec.ts', 'backup-journey.spec.ts', 'bpmf-backup-cross-tab.spec.ts', 'cross-tab-progress.spec.ts', 'bpmf-writing-space.spec.ts', 'bpmf-levels.spec.ts', 'bpmf-direct-quiz-entry.spec.ts', 'support-lock.spec.ts', 'bpmf-load-timing.spec.ts', 'bpmf-recording-playback.spec.ts', 'bpmf-writer-back.spec.ts', 'bpmf-picture-compact.spec.ts', 'bpmf-picture-quiz-replay.spec.ts', 'bpmf-parent-picture.spec.ts', 'bpmf-parent-listen-review.spec.ts', 'bpmf-parent-confirm-overlay.spec.ts', 'quiz-empty-hearts.spec.ts', 'bpmf-threshold-replay.spec.ts', 'bpmf-partial-stroke-save.spec.ts', 'bpmf-image-memory.spec.ts', 'bpmf-next-first-screen.spec.ts', 'board985-quiz-next.spec.ts', 'bpmf-map-labels.spec.ts', 'bpmf-orientation-cold-prompt.spec.ts', 'bpmf-voice-off-cross-tab.spec.ts'],
  use: { ...base.use, baseURL },
  webServer: base.webServer && !Array.isArray(base.webServer)
    ? { ...base.webServer, url: baseURL }
    : base.webServer,
});

