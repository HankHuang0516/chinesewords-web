import { createContext, useContext } from 'react';

// 設定存 localStorage 一個 JSON（跟進度分開，清進度不會清設定）。
export type VoiceSpeed = 'slow' | 'mid' | 'fast';
export type Hand = 'left' | 'right';

export interface Settings {
  version: 1;
  zhuyin: boolean;
  voice: boolean;
  speed: VoiceSpeed;
  hand: Hand;
}

export const SPEED_RATE: Record<VoiceSpeed, number> = { slow: 0.65, mid: 0.8, fast: 1.0 };

const KEY = 'chinesewords-settings';

export function defaultSettings(): Settings {
  return { version: 1, zhuyin: true, voice: true, speed: 'mid', hand: 'right' };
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
    hand: r.hand === 'left' ? 'left' : 'right',
  };
}

export function loadSettings(): Settings {
  try {
    const s = localStorage.getItem(KEY);
    return migrateSettings(s ? JSON.parse(s) : null);
  } catch {
    return defaultSettings();
  }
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
