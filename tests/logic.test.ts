import { describe, expect, it } from 'vitest';
import { splitZhuyin } from '../src/components/Ruby';
import { hitSlot, seededShuffle } from '../src/components/TileBoard';
import {
  emptyProgress,
  isLearned,
  markGuideSeen,
  markLearned,
  migrate,
  recordWriting,
} from '../src/progress/progress';
import { buildStations, nextStationAfter } from '../src/screens/LessonMap';
import type { Lesson } from '../src/data/types';

describe('注音拆解', () => {
  it('聲調分開', () => {
    expect(splitZhuyin('ㄕㄡˇ')).toEqual({ letters: ['ㄕ', 'ㄡ'], tone: 'ˇ', light: false });
    expect(splitZhuyin('ㄆㄞ')).toEqual({ letters: ['ㄆ', 'ㄞ'], tone: null, light: false });
  });
  it('輕聲點在上面', () => {
    expect(splitZhuyin('˙ㄉㄜ')).toEqual({ letters: ['ㄉ', 'ㄜ'], tone: '˙', light: true });
  });
});

describe('拖放命中', () => {
  const rects = [
    { left: 0, top: 0, right: 80, bottom: 80 },
    { left: 100, top: 0, right: 180, bottom: 80 },
    null,
  ];
  it('點在格子裡', () => {
    expect(hitSlot(40, 40, rects)).toBe(0);
    expect(hitSlot(140, 40, rects)).toBe(1);
  });
  it('寬容範圍內也算', () => {
    expect(hitSlot(90, 40, rects)).toBe(0);
  });
  it('外面不算', () => {
    expect(hitSlot(300, 300, rects)).toBe(-1);
  });
  it('洗牌穩定', () => {
    expect(seededShuffle([1, 2, 3, 4], '拍手')).toEqual(seededShuffle([1, 2, 3, 4], '拍手'));
    expect([...seededShuffle([1, 2, 3, 4], 'x')].sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('進度', () => {
  it('標記學完與寫字紀錄', () => {
    let p = emptyProgress();
    p = recordWriting(p, 'k1-01', '拍', 2);
    expect(isLearned(p, 'k1-01', '拍')).toBe(false);
    p = markLearned(p, 'k1-01', '拍');
    expect(isLearned(p, 'k1-01', '拍')).toBe(true);
    expect(p.chars['k1-01']['拍'].writeCount).toBe(1);
    expect(p.chars['k1-01']['拍'].mistakes).toBe(2);
  });
  it('舊格式或壞資料不卡住', () => {
    expect(migrate(null).version).toBe(1);
    expect(migrate({ version: 99 }).chars).toEqual({});
    expect(migrate({ version: 1, chars: { a: {} } }).quizStars).toEqual({});
  });
});

describe('地圖站點', () => {
  it('每段後有測驗、終點故事書', () => {
    const lesson = {
      groups: [['拍', '手'], ['左']],
    } as Lesson;
    expect(buildStations(lesson).map((s) => s.kind)).toEqual([
      'char',
      'char',
      'quiz',
      'char',
      'quiz',
      'story',
    ]);
  });
  it('看板 #982：測驗下一關是地圖下一站，題庫後是故事書', () => {
    const lesson = {
      groups: [['拍', '手'], ['左']],
      quizBank: [{ stem: 'x', answer: '拍' }],
    } as unknown as Lesson;
    expect(nextStationAfter(lesson, { kind: 'quiz', quizIndex: 0 })).toEqual({ kind: 'char', char: '左' });
    expect(nextStationAfter(lesson, { kind: 'quiz', quizIndex: 1 })?.kind).toBe('quizBank');
    expect(nextStationAfter(lesson, { kind: 'quizBank' })?.kind).toBe('story');
    expect(nextStationAfter(lesson, { kind: 'quiz', quizIndex: 9 })).toBeUndefined();
  });
});

import {
  markStoryRead,
  quizStarsOf,
  recordQuiz,
  starsForHearts,
} from '../src/progress/progress';
import { quizUnlocked, storyUnlocked } from '../src/screens/LessonMap';
import { defaultSettings, migrateSettings } from '../src/settings/settings';

describe('測驗星星與紀錄', () => {
  it('心換星：5 心 3 星、3~4 心 2 星、其他 1 星', () => {
    expect(starsForHearts(5)).toBe(3);
    expect(starsForHearts(4)).toBe(2);
    expect(starsForHearts(3)).toBe(2);
    expect(starsForHearts(2)).toBe(1);
    expect(starsForHearts(0)).toBe(0);
  });
  it('星星取最好、錯題追加', () => {
    let p = emptyProgress();
    p = recordQuiz(p, 'k1-01', 0, 2, [{ itemIndex: 1, chose: '左' }]);
    expect(quizStarsOf(p, 'k1-01', 0)).toBe(2);
    p = recordQuiz(p, 'k1-01', 0, 1, []);
    expect(quizStarsOf(p, 'k1-01', 0)).toBe(2);
    expect(p.quizMistakes).toHaveLength(1);
    expect(p.quizMistakes[0]).toMatchObject({ lessonId: 'k1-01', quizIndex: 0, chose: '左' });
  });
  it('故事書讀完有記、舊進度補 storyRead', () => {
    const p = markStoryRead(emptyProgress(), 'k1-01');
    expect(p.storyRead['k1-01']).toBe(true);
    expect(migrate({ version: 1, chars: {} }).storyRead).toEqual({});
  });
});

describe('解鎖邏輯', () => {
  const lesson = {
    id: 'k1-01',
    groups: [['拍', '手'], ['左']],
    chars: [{ char: '拍' }, { char: '手' }, { char: '左' }],
    quizzes: [{ afterChars: ['拍', '手'], items: [] }, { afterChars: ['左'], items: [] }],
  } as unknown as Lesson;
  it('段內字學完才解測驗、全部完成才解故事書', () => {
    let p = emptyProgress();
    expect(quizUnlocked(lesson, p, 0)).toBe(false);
    p = markLearned(markLearned(p, 'k1-01', '拍'), 'k1-01', '手');
    expect(quizUnlocked(lesson, p, 0)).toBe(true);
    expect(quizUnlocked(lesson, p, 1)).toBe(false);
    expect(storyUnlocked(lesson, p)).toBe(false);
    p = markLearned(p, 'k1-01', '左');
    p = recordQuiz(p, 'k1-01', 0, 3, []);
    expect(storyUnlocked(lesson, p)).toBe(false);
    p = recordQuiz(p, 'k1-01', 1, 1, []);
    expect(storyUnlocked(lesson, p)).toBe(true);
  });
});

describe('設定', () => {
  it('預設與壞資料', () => {
    expect(migrateSettings(null)).toEqual(defaultSettings());
    expect(migrateSettings({ zhuyin: false, speed: 'fast', hand: 'left' })).toMatchObject({
      zhuyin: false,
      voice: true,
      speed: 'fast',
      hand: 'left',
    });
    expect(migrateSettings({ speed: '超快' }).speed).toBe('mid');
  });
});

import { fetchJsonWithRetry, HttpError } from '../src/data/load';

describe('fetchJsonWithRetry（M3 下載失敗自動重試）', () => {
  it('失敗兩次後成功，等待照 1、2 秒級距（測試用縮小值）', async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const fakeFetch = (async () => {
      calls += 1;
      if (calls < 3) return { ok: false, status: 500, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ hello: 'world' }) };
    }) as unknown as typeof fetch;
    const out = await fetchJsonWithRetry<{ hello: string }>(
      'content/index.json',
      [1000, 2000, 4000, 8000],
      fakeFetch,
      async (ms) => {
        sleeps.push(ms);
      },
    );
    expect(out.hello).toBe('world');
    expect(calls).toBe(3);
    expect(sleeps).toEqual([1000, 2000]);
  });

  it('404（課不存在）不重試，直接丟 HttpError', async () => {
    let calls = 0;
    const fakeFetch = (async () => {
      calls += 1;
      return { ok: false, status: 404, json: async () => ({}) };
    }) as unknown as typeof fetch;
    await expect(
      fetchJsonWithRetry('content/k9-99.json', [1, 1], fakeFetch, async () => {}),
    ).rejects.toBeInstanceOf(HttpError);
    expect(calls).toBe(1);
  });
});

import { artHash, bgId, lessonArtId, storyArtId } from '../src/art/Art';

describe('美術插槽 id（與 docs/art/manifest.json 相同演算法）', () => {
  it('同一課 art 描述相同就是同一張，不同描述不同張', () => {
    expect(lessonArtId('k1-01', '女孩拍手')).toBe(lessonArtId('k1-01', '女孩拍手'));
    expect(lessonArtId('k1-01', '女孩拍手')).not.toBe(lessonArtId('k1-01', '兩手相拍'));
    expect(lessonArtId('k1-01', '女孩拍手')).toMatch(/^k1-01\/[0-9a-z]{7}$/);
  });
  it('故事圖 id 依課號＋標題＋頁碼＋句子', () => {
    expect(storyArtId('k1-01', '拍拍手', 0, '拍拍手。')).toBe(
      lessonArtId('k1-01', '故事《拍拍手》第1頁：拍拍手。'),
    );
    expect(artHash('彩虹')).toHaveLength(7);
  });
});

describe('全螢幕背景圖插槽 id', () => {
  it('畫面與地圖各有 tablet/phone 路徑', () => {
    expect(bgId('home', 'tablet')).toBe('bg/home-tablet');
    expect(bgId('home', 'phone')).toBe('bg/home-phone');
    expect(bgId('map-k1-01', 'tablet')).toBe('bg/map-k1-01-tablet');
    expect(bgId('char-stroke', 'phone')).toBe('bg/char-stroke-phone');
  });
});

describe('首次手勢引導 guidesSeen（看板 #179）', () => {
  it('舊進度沒有 guidesSeen 也能 migrate', () => {
    const p = migrate({ version: 1, chars: {}, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 5 });
    expect(p.guidesSeen).toEqual({});
    expect(p.totalSeconds).toBe(5);
  });
  it('markGuideSeen 記住該關、重複呼叫不變、清除進度即重設', () => {
    const p1 = markGuideSeen(emptyProgress(), 'word:k1-01:拍');
    expect(p1.guidesSeen['word:k1-01:拍']).toBe(true);
    expect(markGuideSeen(p1, 'word:k1-01:拍')).toBe(p1);
    expect(emptyProgress().guidesSeen).toEqual({});
  });
});
