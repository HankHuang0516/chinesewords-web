import { createContext, useContext } from 'react';
import { storageKey } from '../support/qa-mode';

// 設定存 localStorage 一個 JSON（跟進度分開，清進度不會清設定）。
export type VoiceSpeed = 'slow' | 'mid' | 'fast';
export type VoiceVolume = 'quiet' | 'normal' | 'loud';
export const VOICE_VOLUME: Record<VoiceVolume, number> = { quiet: 0.35, normal: 0.65, loud: 1 };
export type Hand = 'left' | 'right';
export type StrokeSpeed = 'slow' | 'mid' | 'fast';

export interface Settings {
  version: 1;
  zhuyin: boolean;
  voice: boolean;
  speed: VoiceSpeed;
  volume: VoiceVolume;
  hand: Hand;
  /** 筆順示範動畫的速度 */
  strokeSpeed: StrokeSpeed;
}

export const SPEED_RATE: Record<VoiceSpeed, number> = { slow: 0.65, mid: 0.8, fast: 1.0 };
/** 筆順示範：speed 是 Hanzi Writer 的筆畫速度倍率，gap 是兩筆之間停多久（毫秒）。 */
export const STROKE_SPEED: Record<StrokeSpeed, { speed: number; gap: number }> = {
  slow: { speed: 0.3, gap: 900 },
  mid: { speed: 0.6, gap: 550 },
  fast: { speed: 1.3, gap: 300 },
};

// QA 版（?qa=1）用 -qa 後綴 key 與正式設定隔離；正式模式 key 與舊版逐字相同。
export const SETTINGS_KEY = storageKey('chinesewords-settings');
const KEY = SETTINGS_KEY;

export function defaultSettings(): Settings {
  return { version: 1, zhuyin: true, voice: true, speed: 'mid', volume: 'loud', hand: 'right', strokeSpeed: 'mid' };
}

export function migrateSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Settings>;
  return {
    version: 1,
    zhuyin: typeof r.zhuyin === 'boolean' ? r.zhuyin : d.zhuyin,
    voice: typeof r.voice === 'boolean' ? r.voice : d.voice,
    speed: r.speed === 'slow' || r.speed === 'fast' ? r.speed : 'mid',
    volume: r.volume === 'quiet' || r.volume === 'normal' ? r.volume : d.volume,
    hand: r.hand === 'left' ? 'left' : 'right',
    strokeSpeed: r.strokeSpeed === 'slow' || r.strokeSpeed === 'fast' ? r.strokeSpeed : 'mid',
  };
}

export function readSettingsSnapshot(): Settings | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return defaultSettings();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return migrateSettings(parsed);
  } catch { return null; }
}

export function loadSettings(): Settings {
  return readSettingsSnapshot() ?? defaultSettings();
}

export function updateSettingsPatch(patch: Partial<Omit<Settings, 'version'>>):
  { saved: boolean; settings: Settings | null } {
  const latest = readSettingsSnapshot();
  if (!latest) return { saved: false, settings: null };
  try {
    const next = { ...latest, ...patch };
    localStorage.setItem(KEY, JSON.stringify(next));
    return { saved: true, settings: next };
  } catch { return { saved: false, settings: latest }; }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 存不進去就這次有效，不擋畫面
  }
}

// say() 不是 React 元件，用一個模組層的目前設定同步。
let current: Settings = defaultSettings();
export function setCurrentSettings(s: Settings): void {
  current = s;
}
export function currentSettings(): Settings {
  return current;
}

export const SettingsContext = createContext<Settings>(defaultSettings());
export function useSettings(): Settings {
  return useContext(SettingsContext);
}
