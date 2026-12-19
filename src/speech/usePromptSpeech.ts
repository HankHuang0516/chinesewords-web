import { useEffect } from 'react';
import { useSettings } from '../settings/settings';
import { say, stopSaying } from './say';

/** Only a question change starts an automatic reading, not a rerender. */
export function usePromptSpeech(key: string, text: string) {
  const { voice } = useSettings();
  useEffect(() => {
    if (voice && text) say(text);
    return stopSaying;
  }, [key, text, voice]);
}
