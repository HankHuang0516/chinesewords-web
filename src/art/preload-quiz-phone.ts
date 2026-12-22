import { artMediaUrl } from '../media/shared-media';
import { useEffect, useState } from 'react';
import { bgId, isArtBundled } from './Art';

const PHONE = '(max-width: 640px)';
const QUIZ_PHONE = bgId('quiz', 'phone');
let pending: Promise<void> | undefined;
let settled = false;

function loadPhoneQuizBackground() {
  if (pending) return pending;
  pending = new Promise<void>(resolve => {
    const image = new Image();
    const finish = () => {
      window.clearTimeout(timer);
      image.onload = image.onerror = null;
      settled = true;
      resolve();
    };
    // A broken or very slow image must not lock a child out of the quiz.
    const timer = window.setTimeout(finish, 3500);
    image.onload = () => {
      if (typeof image.decode === 'function') void image.decode().then(finish, finish);
      else finish();
    };
    image.onerror = finish;
    image.src = artMediaUrl(`art/${QUIZ_PHONE}.webp`);
  });
  return pending;
}

/** Start when the lesson opens; direct quiz URLs wait on the same request. */
export function useQuizPhoneBackground(lessonId: string | null) {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  const [ready, setReady] = useState(settled);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const change = () => setPhone(m.matches);
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, []);
  const shouldWarm = Boolean(lessonId && phone && isArtBundled(QUIZ_PHONE));
  useEffect(() => {
    if (!shouldWarm) return;
    let active = true;
    void loadPhoneQuizBackground().then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [shouldWarm]);
  return !shouldWarm || ready || settled;
}
