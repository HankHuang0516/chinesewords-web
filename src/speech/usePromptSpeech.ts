import { useEffect, useRef } from 'react';
import { useSettings } from '../settings/settings';
import { whenPortraitReady } from '../support/phone-sideways';
import { preparePromptSpeech, say, stopSaying } from './say';

/** Only a question change starts an automatic reading, not a rerender. */
export function usePromptSpeech(key: string, text: string, warmWords = false) {
  const { voice } = useSettings();
  const pending = useRef<() => void>(() => {});
  useEffect(() => {
    // 小測驗先下載詞彙，不必等符號播完才發出網路請求；不擋符號開始。
    if (voice && text && warmWords) void preparePromptSpeech(text);
    // 橫著打開時先念「請把手機轉直」，課文提示不要蓋過去。
    const cancel = voice && text ? whenPortraitReady(() => say(text)) : () => {};
    pending.current = cancel;
    return () => { cancel(); stopSaying(); };
  }, [key, text, voice, warmWords]);
  return () => pending.current();
}
