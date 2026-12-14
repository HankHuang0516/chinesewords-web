import { useCallback, useEffect, useState } from 'react';
import type { Lesson, LessonIndex } from './data/types';
import { loadIndex, loadLesson } from './data/load';
import {
  loadProgress,
  markLearned,
  recordWriting,
  saveProgress,
  type Progress,
} from './progress/progress';
import { Home } from './screens/Home';
import { LessonMap } from './screens/LessonMap';
import { CharFlow, type FlowStep } from './screens/CharFlow';
import { say } from './speech/say';

type Route =
  | { name: 'home' }
  | { name: 'map'; lessonId: string }
  | { name: 'char'; lessonId: string; char: string; step: FlowStep };

function parseHash(): Route {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (parts[0] === 'lesson' && parts[1]) {
    if (parts[2] === 'char' && parts[3]) {
      const step = (['stroke', 'word', 'sentence'] as const).includes(parts[4] as FlowStep)
        ? (parts[4] as FlowStep)
        : 'stroke';
      return { name: 'char', lessonId: parts[1], char: parts[3], step };
    }
    return { name: 'map', lessonId: parts[1] };
  }
  return { name: 'home' };
}

function go(route: Route) {
  if (route.name === 'home') location.hash = '#/';
  else if (route.name === 'map') location.hash = `#/lesson/${route.lessonId}`;
  else
    location.hash = `#/lesson/${route.lessonId}/char/${encodeURIComponent(route.char)}/${route.step}`;
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash);
  const [index, setIndex] = useState<LessonIndex | null>(null);
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [error, setError] = useState('');

  useEffect(() => {
    const onHash = () => {
      setError('');
      setRoute(parseHash());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    loadIndex().then(setIndex).catch((e) => { console.error(e); setError('load-failed'); });
  }, []);

  useEffect(() => {
    if (route.name !== 'home' && !lessons[route.lessonId]) {
      loadLesson(route.lessonId)
        .then((l) => setLessons((prev) => ({ ...prev, [l.id]: l })))
        .catch((e) => { console.error(e); setError('load-failed'); });
    }
  }, [route, lessons]);

  const updateProgress = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  if (error) {
    return (
      <main className="screen center-screen">
        <p className="big-message">🌱 這一課還沒準備好</p>
        <p>先回首頁選別的課玩吧！</p>
        <div className="sentence-actions">
          <button
            type="button"
            className="big-btn big-btn-primary"
            data-testid="btn-error-home"
            onClick={() => {
              setError('');
              go({ name: 'home' });
            }}
          >
            🏠 回首頁
          </button>
          <button type="button" className="big-btn" onClick={() => location.reload()}>
            再試一次
          </button>
        </div>
      </main>
    );
  }
  if (!index) {
    return (
      <main className="screen center-screen">
        <p className="big-message">🌈 載入中…</p>
      </main>
    );
  }

  if (route.name === 'home') {
    return (
      <Home
        index={index}
        progress={progress}
        onOpenLesson={(id) => go({ name: 'map', lessonId: id })}
      />
    );
  }

  const lesson = lessons[route.lessonId];
  if (!lesson) {
    return (
      <main className="screen center-screen">
        <p className="big-message">🌈 載入中…</p>
      </main>
    );
  }

  if (route.name === 'map') {
    return (
      <LessonMap
        lesson={lesson}
        progress={progress}
        onBack={() => go({ name: 'home' })}
        onOpenChar={(char) => go({ name: 'char', lessonId: lesson.id, char, step: 'stroke' })}
      />
    );
  }

  const data = lesson.chars.find((c) => c.char === route.char);
  if (!data) {
    return (
      <main className="screen center-screen">
        <p className="big-message">找不到這個字</p>
        <button
          type="button"
          className="big-btn"
          onClick={() => go({ name: 'map', lessonId: lesson.id })}
        >
          回地圖
        </button>
      </main>
    );
  }

  return (
    <CharFlow
      key={`${lesson.id}-${data.char}-${route.step}`}
      lesson={lesson}
      data={data}
      step={route.step}
      onStepChange={(step) => go({ name: 'char', lessonId: lesson.id, char: data.char, step })}
      onBack={() => {
        // 返回鍵回上一步：拼句→拼詞→筆順→地圖（WEB-PLAN 第 5 節）
        if (route.step === 'sentence' && data.words.length > 0)
          go({ name: 'char', lessonId: lesson.id, char: data.char, step: 'word' });
        else if (route.step !== 'stroke')
          go({ name: 'char', lessonId: lesson.id, char: data.char, step: 'stroke' });
        else go({ name: 'map', lessonId: lesson.id });
      }}
      onWritingDone={(mistakes) =>
        updateProgress((p) => recordWriting(p, lesson.id, data.char, mistakes))
      }
      onFinish={() => {
        updateProgress((p) => markLearned(p, lesson.id, data.char));
        say(`「${data.char}」學完了！`);
        go({ name: 'map', lessonId: lesson.id });
      }}
    />
  );
}
