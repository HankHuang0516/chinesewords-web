import { afterEach, expect, test, vi } from 'vitest';

const progress = { version: 1, chars: {}, quizStars: { 'bpmf-01': [3] },
  quizMistakes: [], storyRead: {}, totalSeconds: 120 };
const settings = { version: 1, zhuyin: true, voice: true, speed: 'mid', hand: 'right', strokeSpeed: 'mid' };
function seed() {
  const values = new Map([['bpmf-progress', JSON.stringify(progress)], ['bpmf-settings', JSON.stringify(settings)]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  });
  return values;
}
async function open(search: string) {
  vi.resetModules();
  vi.stubGlobal('location', { search });
  return { progress: await import('../src/progress/progress'), settings: await import('../src/settings/settings') };
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

test('QA 僅讀自己的初始進度與設定；正常進度與設定原始鍵保持不變', async () => {
  const s = seed();
  s.set('bpmf-settings', JSON.stringify({...settings, voice: false, hand: 'left'}));
  const qa = await open('?qa=1');
  expect(qa.progress.PROGRESS_KEY).toBe('bpmf-progress-qa');
  expect(qa.settings.SETTINGS_KEY).toBe('bpmf-settings-qa');
  expect(qa.progress.loadProgress()).toEqual(qa.progress.emptyProgress());
  expect(qa.settings.loadSettings()).toEqual(qa.settings.defaultSettings());
  const normal = await open('');
  expect(normal.progress.PROGRESS_KEY).toBe('bpmf-progress');
  expect(normal.settings.SETTINGS_KEY).toBe('bpmf-settings');
  expect(normal.progress.loadProgress()).toEqual(progress);
  expect(normal.settings.loadSettings()).toMatchObject({voice:false, hand:'left'});
});

test('QA 清進度、練習、匯入及設定更新不覆蓋正常存檔；重新開啟各自保留', async () => {
  const s = seed();
  const old = s.get('bpmf-progress');
  const oldSettings = s.get('bpmf-settings');
  const qa = await open('?qa=1');
  expect(qa.progress.saveProgress(qa.progress.emptyProgress())).toBe(true);
  expect(s.get('bpmf-progress')).toBe(old);
  expect(qa.progress.saveProgress(qa.progress.recordQuiz(qa.progress.emptyProgress(),'bpmf-02',0,2,[]))).toBe(true);
  const { deserializeProgress } = await import('../src/progress/backup');
  const imported = deserializeProgress(JSON.stringify({...progress, quizStars:{'bpmf-03':[1]}}));
  expect(qa.progress.saveProgress(imported)).toBe(true);
  expect(qa.settings.updateSettingsPatch({voice:false,hand:'left'}).saved).toBe(true);
  qa.settings.saveSettings({...qa.settings.defaultSettings(),strokeSpeed:'slow',voice:false});
  expect(s.get('bpmf-progress')).toBe(old);
  expect(s.get('bpmf-settings')).toBe(oldSettings);
  const nextQa = await open('?qa=1');
  expect(nextQa.progress.loadProgress().quizStars).toEqual({'bpmf-03':[1]});
  expect(nextQa.settings.loadSettings()).toMatchObject({voice:false,strokeSpeed:'slow'});
  const normal = await open('?qa=0');
  expect(normal.progress.loadProgress()).toEqual(progress);
  expect(normal.settings.loadSettings()).toEqual(settings);
});

test('正常模式更新也不覆蓋既有 QA 存檔及設定', async () => {
  const s = seed();
  const qa = await open('?qa=1');
  qa.progress.saveProgress({...qa.progress.emptyProgress(), quizStars:{'bpmf-09':[3]}});
  qa.settings.saveSettings({...qa.settings.defaultSettings(),voice:false});
  const qaProgress = s.get('bpmf-progress-qa');
  const qaSettings = s.get('bpmf-settings-qa');
  const normal = await open('?qa=0');
  normal.progress.saveProgress(normal.progress.emptyProgress());
  normal.settings.updateSettingsPatch({hand:'left'});
  expect(s.get('bpmf-progress-qa')).toBe(qaProgress);
  expect(s.get('bpmf-settings-qa')).toBe(qaSettings);
  const nextQa = await open('?qa=1');
  expect(nextQa.progress.loadProgress().quizStars).toEqual({'bpmf-09':[3]});
  expect(nextQa.settings.loadSettings().voice).toBe(false);
});
