import { useEffect, useRef } from 'react';
import { currentSettings, useSettings } from '../settings/settings';
import { phoneSideways, whenPortraitReady } from '../support/phone-sideways';
import { preparePromptSpeech, say, stopSaying } from './say';

/** Only a question change starts an automatic reading, not a rerender. */
export function usePromptSpeech(key: string, text: string, warmWords = false) {
  const { voice } = useSettings();
  const pending = useRef<() => void>(() => {});
  useEffect(() => {
    // 小測驗先下載詞彙，不必等符號播完才發出網路請求；不擋符號開始。
    const enabled = currentSettings().voice;
    if (enabled && text && warmWords) void preparePromptSpeech(text);
    // 橫著打開時先念「請把手機轉直」，課文提示不要蓋過去。
    const cancel = enabled && text ? whenPortraitReady(() => say(text)) : () => {};
    pending.current = cancel;
    return () => {
      cancel();
      // 橫放／轉直交棒前，OrientationNotice 擁有全域語音。
      // 題目掛載、換題或卸載只取消自己的待播，不能中止通知。
      // 直放時仍停止既有語音（包含手動重播）；關語音另由下方處理。
      if (!phoneSideways() && !document.querySelector('dialog.orientation-notice[open]')) stopSaying();
    };
  }, [key, text, warmWords]);

  useEffect(() => {
    // 關語音會取消本題（包括還在下載或等待轉直）。重新開啟只允許
    // 下一次點播放或換題，不應把剛才取消的同題自動念回來。
    if (!voice) {
      pending.current();
      stopSaying();
    }
  }, [voice]);

  return () => pending.current();
}
