import { useEffect } from 'react';
import { useSettings } from '../settings/settings';
import { phoneSideways } from '../support/phone-sideways';
import { say, stopSaying } from './say';

/** Only a question change starts an automatic reading, not a rerender. */
export function usePromptSpeech(key: string, text: string) {
  const { voice } = useSettings();
  useEffect(() => {
    // 橫著打開時先念「請把手機轉直」，課文提示不要蓋過去。
    if (voice && text && !phoneSideways()) say(text);
    return stopSaying;
  }, [key, text, voice]);
}
