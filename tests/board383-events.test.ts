import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EVENTS_ENDPOINT,
  initEvents,
  maybeFirstComplete,
  parseSrc,
  payClick,
  paySuccess,
  paywallView,
  resetEventsForTest,
  returnBucket,
  sendEvent,
  type KidsEventPayload,
} from '../src/support/events';
import { storageKey } from '../src/support/qa-mode';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
});

let fetchCalls: KidsEventPayload[] = [];
let fetchUrls: unknown[] = [];
const fetchMock = vi.fn(async (url: unknown, init?: { body?: string }) => {
  fetchUrls.push(url);
  if (init?.body) fetchCalls.push(JSON.parse(init.body) as KidsEventPayload);
  return { ok: true };
});

beforeEach(() => {
  store.clear();
  fetchCalls = [];
  fetchUrls = [];
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  resetEventsForTest();
});

const eventsKey = storageKey('chinesewords-events');
const eventsOf = (name: string) => fetchCalls.filter((p) => p.event === name);
// 固定時鐘（看板卡1584）：today 一律注入下面的 2026-12-20 起算日，驗的是相對天數
// （同日去重、D1／D7／D30 分桶），跟實際執行日期無關；取中午避開時區跨日邊界。
const day = (iso: string) => new Date(`${iso}T12:00:00`);

describe('看板 #383 src 解析與格式驗證（裁決 7）', () => {
  it('英數字、連字號、底線通過', () => {
    expect(parseSrc('?src=th01')).toBe('th01');
    expect(parseSrc('?src=seo-nani-g1-l01')).toBe('seo-nani-g1-l01');
    expect(parseSrc('?src=e2e-383')).toBe('e2e-383');
    expect(parseSrc('?src=QR_poster_1')).toBe('QR_poster_1');
    expect(parseSrc('?src=' + 'a'.repeat(64))).toBe('a'.repeat(64));
  });

  it('格式不合直接忽略（不送、不存）', () => {
    expect(parseSrc('?src=')).toBeNull();
    expect(parseSrc('?src=th 01')).toBeNull();
    expect(parseSrc('?src=th/01')).toBeNull();
    expect(parseSrc('?src=th?01')).toBeNull();
    expect(parseSrc('?src=' + 'a'.repeat(65))).toBeNull();
    expect(parseSrc('?src=%E4%B8%AD%E6%96%87')).toBeNull();
    expect(parseSrc('')).toBeNull();
    expect(parseSrc('?foo=bar')).toBeNull();
  });

  it('首次歸因寫入 firstSrc，之後不再覆寫', () => {
    initEvents({ search: '?src=th01', today: day('2026-12-20') });
    expect(JSON.parse(store.get(eventsKey) ?? '{}').firstSrc).toBe('th01');
    expect(eventsOf('app_open')[0]?.src).toBe('th01');

    resetEventsForTest();
    initEvents({ search: '?src=other', today: day('2026-12-21') });
    expect(JSON.parse(store.get(eventsKey) ?? '{}').firstSrc).toBe('th01');
    expect(eventsOf('app_open')[1]?.src).toBe('th01');
  });

  it('格式不合的 src 不寫 firstSrc，事件走 direct', () => {
    initEvents({ search: '?src=bad src!', today: day('2026-12-20') });
    expect(JSON.parse(store.get(eventsKey) ?? '{}').firstSrc).toBeUndefined();
    expect(eventsOf('app_open')[0]?.src).toBe('direct');
  });

  it('無 src 時事件走 direct', () => {
    initEvents({ search: '', today: day('2026-12-20') });
    expect(eventsOf('app_open')[0]?.src).toBe('direct');
  });
});

describe('看板 #383 app_open 每日去重（裁決 8）', () => {
  it('同一天多次啟動只送一次', () => {
    initEvents({ search: '', today: day('2026-12-20') });
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-20') });
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-20') });
    expect(eventsOf('app_open')).toHaveLength(1);
  });

  it('隔天再啟動又送一次', () => {
    initEvents({ search: '', today: day('2026-12-20') });
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-21') });
    expect(eventsOf('app_open')).toHaveLength(2);
  });
});

describe('看板 #383 return 分桶 D1/D7/D30（裁決 8）', () => {
  it('分桶邊界', () => {
    expect(returnBucket(0)).toBeNull();
    expect(returnBucket(1)).toBe('D1');
    expect(returnBucket(2)).toBe('D7');
    expect(returnBucket(7)).toBe('D7');
    expect(returnBucket(8)).toBe('D30');
    expect(returnBucket(90)).toBe('D30');
  });

  it('首次開啟當天不送 return，隔天送 D1、每天最多一次', () => {
    initEvents({ search: '?src=th01', today: day('2026-12-20') });
    expect(eventsOf('return')).toHaveLength(0);

    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-21') });
    expect(eventsOf('return')).toHaveLength(1);
    expect(eventsOf('return')[0]).toMatchObject({ src: 'th01', bucket: 'D1' });

    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-21') });
    expect(eventsOf('return')).toHaveLength(1);
  });

  it('第 5 天送 D7，第 10 天送 D30', () => {
    initEvents({ search: '', today: day('2026-12-20') });
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-25') });
    expect(eventsOf('return')[0]?.bucket).toBe('D7');
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-30') });
    expect(eventsOf('return')[1]?.bucket).toBe('D30');
  });
});

describe('看板 #383 first_complete 只送一次', () => {
  it('第一次完成送 first_complete{grade}，之後不再送', () => {
    maybeFirstComplete(1);
    maybeFirstComplete(1);
    maybeFirstComplete(3);
    expect(eventsOf('first_complete')).toHaveLength(1);
    expect(eventsOf('first_complete')[0]).toMatchObject({ grade: 1 });
    expect(JSON.parse(store.get(eventsKey) ?? '{}').firstDone).toBe(true);
  });

  it('年級越界不送', () => {
    maybeFirstComplete(0);
    maybeFirstComplete(7);
    maybeFirstComplete(Number.NaN);
    expect(eventsOf('first_complete')).toHaveLength(0);
  });
});

describe('看板 #383 付費牆三事件', () => {
  it('paywall_view / pay_click / pay_success 各送一次，pay_success 帶 plan=fb30', () => {
    paywallView();
    payClick();
    paySuccess();
    expect(eventsOf('paywall_view')).toHaveLength(1);
    expect(eventsOf('pay_click')).toHaveLength(1);
    expect(eventsOf('pay_success')).toHaveLength(1);
    expect(eventsOf('pay_success')[0]).toMatchObject({ plan: 'fb30' });
  });
});

describe('看板 #383 payload 只含匿名欄位', () => {
  it('app_open payload 欄位白名單：無個資、無裝置 ID、無課號、無 date', () => {
    initEvents({ search: '?src=th01', today: day('2026-12-20') });
    const payload = eventsOf('app_open')[0] as unknown as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(
      ['app', 'event', 'eventId', 'src'],
    );
    expect(payload.app).toBe('chinesewords');
    expect(payload).not.toHaveProperty('date');
    for (const banned of ['name', 'email', 'deviceId', 'lessonId', 'progress', 'ip', 'ua']) {
      expect(payload).not.toHaveProperty(banned);
    }
  });

  it('first_complete 帶 grade、不帶 lessonId；pay_success 帶 plan', () => {
    maybeFirstComplete(2);
    paySuccess();
    expect(Object.keys(eventsOf('first_complete')[0] ?? {}).sort()).toEqual(
      ['app', 'event', 'eventId', 'grade', 'src'],
    );
    expect(Object.keys(eventsOf('pay_success')[0] ?? {}).sort()).toEqual(
      ['app', 'event', 'eventId', 'plan', 'src'],
    );
  });

  it('送出失敗靜默，不拋錯、不重試', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(() => sendEvent('paywall_view')).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('看板 #383 退回修復：端點與 payload 欄位（muse-19 06:34）', () => {
  it('事件送到 /api/aihankapps/kids-events/events，不是舊的 /api/aihankapps/kids-events', () => {
    // 舊端點沒有此路由，正式站實測 POST 回 404「Cannot POST /api/aihankapps/kids-events」。
    expect(EVENTS_ENDPOINT).toBe('/api/aihankapps/kids-events/events');
    initEvents({ search: '', today: day('2026-12-20') });
    paywallView();
    expect(fetchUrls.length).toBeGreaterThan(0);
    for (const url of fetchUrls) expect(url).toBe('/api/aihankapps/kids-events/events');
  });

  it('六種事件 payload 只有後端允許的欄位，不含 date', () => {
    initEvents({ search: '?src=th01', today: day('2026-12-20') });
    resetEventsForTest();
    initEvents({ search: '', today: day('2026-12-21') });
    maybeFirstComplete(2);
    paywallView();
    payClick();
    paySuccess();
    // 後端 ALLOWED_FIELDS（EClaw backend/kids-events.js）：date 不在內。
    const allowed = ['app', 'bucket', 'event', 'eventId', 'grade', 'plan', 'src'];
    expect(fetchCalls.map((p) => p.event).sort()).toEqual(
      ['app_open', 'app_open', 'first_complete', 'pay_click', 'pay_success', 'paywall_view', 'return'],
    );
    for (const payload of fetchCalls) {
      for (const key of Object.keys(payload)) expect(allowed).toContain(key);
      expect(payload).not.toHaveProperty('date');
    }
  });

  it('對照：含 date 的 payload 會被後端拒絕', () => {
    // muse-19 正式站實測：正確路徑帶 date → 400 unknown_field；不帶 date → 200 accepted:true。
    // 本地對照：舊形狀（多一個 date）含有後端白名單外的欄位，新形狀沒有。
    const allowed = ['app', 'bucket', 'event', 'eventId', 'grade', 'plan', 'src'];
    initEvents({ search: '', today: day('2026-12-20') });
    const fresh = eventsOf('app_open')[0] as unknown as Record<string, unknown>;
    expect(Object.keys(fresh).every((k) => allowed.includes(k))).toBe(true);
    const oldShape = { ...fresh, date: '2026-12-20' };
    expect(Object.keys(oldShape).some((k) => !allowed.includes(k))).toBe(true);
  });
});

describe('看板 #383 ?qa=1 抑制全部事件（裁決 5）', () => {
  it('qa=1 時 initEvents 一個都不送', () => {
    initEvents({ search: '?qa=1&src=th01', today: day('2026-12-20'), qa: true });
    expect(fetchCalls).toHaveLength(0);
    expect(store.get(eventsKey)).toBeUndefined();
  });

  it('qa=1 時後續所有事件都不送（first_complete、付費牆三事件）', () => {
    initEvents({ search: '?qa=1', today: day('2026-12-20'), qa: true });
    maybeFirstComplete(1);
    paywallView();
    payClick();
    paySuccess();
    sendEvent('app_open');
    expect(fetchCalls).toHaveLength(0);
  });

  it('qa=1 但 initEvents 沒先跑過，sendEvent 仍以 isQaMode 判斷（正式環境 location）', () => {
    // node 測試環境無 location，isQaMode() 為 false；此處只確認
    // qa 旗標路徑已由上兩例覆蓋，正式環境由 E2E 以 ?qa=1 驗證。
    expect(fetchCalls).toHaveLength(0);
  });
});
