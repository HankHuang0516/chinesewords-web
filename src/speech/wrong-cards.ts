import { useEffect } from 'react';
import { currentSettings } from '../settings/settings';
import { preloadFirstVoice } from './voice-library';
import sayReadingExceptions from './say-reading-exceptions.json';

// 看板 #1060（Mac 04:10）：選錯用「字＋這一題畫面上的注音」找錄音，
// 多音字（長／樂／的…）只看字會播到別的讀音。單字補錄索引 key 約定
// 「字（注音）」（如「長（ㄔㄤˊ）」）；本課字卡 say 只有讀音與畫面注音
// 相同時才可播。都沒有時，同音字共用一支：索引 key 只寫「（注音）」
// （「燈」「登」都播「（ㄉㄥ）」），字是照注音找的，不會播到別的讀音。找不到同讀音錄音＝確定缺錄音，只念重試詞，
// 不可以退回只看字（裸字 key／不同讀音 say 都不可播）。
export interface WrongCardTarget {
  char: string;
  /** 畫面注音；null＝畫面無注音、讀音不明，不查任何錄音（當缺錄音）。 */
  zhuyin?: string | null;
  /** 本課字卡 say 文字與其讀音，讀音與畫面注音相同才列候選。 */
  say?: string;
  sayZhuyin?: string;
}

export function wrongCardRecordingTexts(target: WrongCardTarget): string[] {
  if (target.zhuyin === null) return [];
  if (target.zhuyin) {
    return [
      `${target.char}（${target.zhuyin}）`,
      ...(target.say && target.sayZhuyin === target.zhuyin ? [target.say] : []),
      `（${target.zhuyin}）`,
    ];
  }
  return [target.say ?? target.char];
}

interface WrongCardChar {
  char: string;
  zhuyin: string;
  say?: string;
  words?: readonly { w: string; ruby: readonly { c: string; z: string | null }[] }[];
  otherReadings?: readonly unknown[];
}

/**
 * say 的實際讀音：先以錄音來源 manifest 完整注音首尾標音為準
 * （say-reading-exceptions.json，由 scripts/board1060-say-readings.mjs
 * 全量掃描重產，守衛測試對帳）。例詞 ruby 推定與首尾標音衝突時
 * 照首尾標音——翰林二上「蝦，蝦蟆的蝦」例詞讀ㄏㄚˊ、錄音首尾標ㄒㄧㄚ，
 * 牌面ㄏㄚˊ播這支是錯讀音（Dot 複審退修）；例外表 null＝無法確認不播。
 * 不在例外表者由 say 裡含的詞在 words 的 ruby 判定（首現讀音），
 * 不可以直接等於字卡 zhuyin——k1-06 長字卡ㄓㄤˇ、say「長，好長的長」
 * 實際讀ㄔㄤˊ，照字卡注音判會在牌面ㄓㄤˇ時播錯讀音（muse-15 退回）。
 * say 詞不在 words 查不到讀音時：多音字（otherReadings 非空）回 undefined
 * 不播 say；非多音字才用字卡 zhuyin。
 */
const SAY_READING_EXCEPTIONS: Record<string, string | null> = sayReadingExceptions;

function sayReading(own: WrongCardChar): string | undefined {
  if (!own.say) return undefined;
  if (own.say in SAY_READING_EXCEPTIONS) return SAY_READING_EXCEPTIONS[own.say] ?? undefined;
  for (const word of own.words ?? []) {
    if (!own.say.includes(word.w)) continue;
    const reading = word.ruby.find((r) => r.c === own.char && r.z)?.z;
    if (reading) return reading;
  }
  return own.otherReadings?.length ? undefined : own.zhuyin;
}

/** 放錯時念的、進題時先抓的，同一個算法，兩邊不會抓到不同的錄音。 */
export function wrongCardTarget(
  chars: readonly WrongCardChar[], char: string, zhuyin: string | null | undefined,
): WrongCardTarget {
  const own = chars.find((c) => c.char === char);
  return { char, zhuyin: zhuyin ?? null, say: own?.say, sayZhuyin: own ? sayReading(own) : undefined };
}

/**
 * 進到一題時，先抓這一題幾個選項的單字錄音，放錯才不用等（看板 #1060）。
 * 上千支單字只在這裡抓，開課時一支都不抓。key 換了才算換題，重畫不重抓。
 */
export function usePreloadWrongCards(key: string, targets: readonly WrongCardTarget[]): void {
  useEffect(() => {
    if (!currentSettings().voice) return;
    for (const texts of new Set(targets.map((t) => JSON.stringify(wrongCardRecordingTexts(t))))) {
      void preloadFirstVoice(JSON.parse(texts) as string[]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- targets 跟著 key 走
  }, [key]);
}
