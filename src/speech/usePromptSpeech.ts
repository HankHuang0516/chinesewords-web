import { useEffect } from 'react';
import { useSettings } from '../settings/settings';
import { say, stopSaying } from './say';
import { phoneSideways } from '../support/phone-sideways';

const orientationOwnsSpeech = () => phoneSideways() || Boolean(document.querySelector('dialog.orientation-notice[open]'));

/** Only a question change starts an automatic reading, not a rerender. */
export function usePromptSpeech(key: string, text: string) {
  const { voice } = useSettings();
  useEffect(() => {
    if (voice && text) say(text);
    // Even with the orientation notice active, turning voice off is explicit.
    if (!voice && orientationOwnsSpeech()) stopSaying();
    // The notice owns global audio while sideways (or before its dialog closes).
    // A question effect's mount/change/unmount must not cancel that recording.
    return () => { if (!orientationOwnsSpeech()) stopSaying(); };
  }, [key, text, voice]);
}
