import { artMediaUrl } from '../media/shared-media';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { say } from '../speech/say';
import { Art } from '../art/Art';
import './clay-about.css';

const STAGE_ART = 'art/ui/stage-skins/';

const LINKS: { label: string; url: string; note: string }[] = [
  {
    label: 'kids-chinese',
    url: 'https://github.com/leyleyaiink/kids-chinese',
    note: '生字表、注音、部首、筆畫數來源',
  },
  {
    label: 'Hanzi Writer Data',
    url: 'https://github.com/chanind/hanzi-writer-data',
    note: '筆順來源，字形改過（Arphic 授權）',
  },
  {
    label: 'Make Me a Hanzi',
    url: 'https://github.com/skishore/makemeahanzi',
    note: 'Hanzi Writer Data 的原始專案',
  },
  {
    label: 'Hanzi Writer',
    url: 'https://github.com/chanind/hanzi-writer',
    note: '筆順動畫與描寫判定（MIT 授權）',
  },
  {
    label: '筆順資料授權全文',
    url: new URL(`${import.meta.env.BASE_URL}licenses/ARPHICPL.TXT`, window.location.href).href,
    note: '文鼎科技 Arphic Public License',
  },
];

/** 關於頁：資料來源、隱私；外部連結要家長長按 2 秒才打得開（WEB-PLAN 第 10 節）。 */
export function About({ onBack }: { onBack: () => void }) {
  const [toast, setToast] = useState('');
  const [builtAt, setBuiltAt] = useState<string | null | undefined>(undefined);
  const [holdingUrl, setHoldingUrl] = useState('');
  const sources = useRef<HTMLHeadingElement>(null);
  const help = useRef<HTMLParagraphElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);

  useLayoutEffect(() => {
    // The home list and this page share a document; don't carry the list's scroll offset.
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    // BUILD.txt is placed next to index.html by the existing release process.
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (!controller.signal.aborted) setBuiltAt(null);
      controller.abort();
    }, 5000);
    fetch(`${import.meta.env.BASE_URL}BUILD.txt`, { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.text() : '')
      .then(text => {
        const line = text.split(/\r?\n/, 2)[1]?.trim();
        const built = line?.match(/^built:\s+(\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2})? [+-]\d{4})$/)?.[1];
        if (!controller.signal.aborted) setBuiltAt(built ?? null);
      })
      .catch(() => { if (!controller.signal.aborted) setBuiltAt(null); })
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const startHold = (url: string) => {
    fired.current = false;
    setHoldingUrl(url);
    timer.current = setTimeout(() => {
      fired.current = true;
      setHoldingUrl('');
      window.open(url, '_blank', 'noopener,noreferrer');
    }, 2000);
  };
  const endHold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHoldingUrl('');
    if (!fired.current) {
      setToast('外部連結要請家長長按 2 秒喔');
      say('長按兩秒');
      setTimeout(() => setToast(''), 2200);
    }
  };

  return (
    <main className="screen about-screen clay-about">
      <header className="topbar">
        <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title">
          <picture aria-hidden="true">
            <source media="(max-width: 640px)" srcSet={artMediaUrl(`${STAGE_ART}about-title-mobile.webp`)} />
            <img src={artMediaUrl(`${STAGE_ART}about-title-ipad.webp`)} alt="" />
          </picture>
          <span>關於</span>
        </h1>
        <div className="r1-about-tools">
          <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label="資料來源" onClick={() => sources.current?.focus()}><Art id="ui/book" decorative /></button>
          <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label="使用說明" onClick={() => help.current?.focus()}>
            <img src={artMediaUrl(`${STAGE_ART}about-help.webp`)} alt="" />
          </button>
        </div>
      </header>

      <Art id="ui/stage-skins/map-kids-full" className="r1-about-kids" decorative />
      <Art id="ui/stage-skins/settings-girl" className="r1-about-girl" decorative />
      <div className="r1-about-emblem" aria-hidden="true">
        <Art id="ui/rainbow" className="r1-about-rainbow" decorative />
      </div>
      <section className="about-list">
        <div className="about-box">
          {builtAt !== undefined && (
            <p className="about-build" data-testid="about-build">
              {builtAt ? <><strong>本版更新：</strong>{builtAt.endsWith(' +0800') ? `${builtAt.slice(0, -6)}（台灣時間）` : builtAt}</> : '目前無法讀取本版更新時間'}
            </p>
          )}
          <p ref={help} tabIndex={-1}><strong>國小認字寫字</strong>：聽讀、寫字、拼詞，一步一步學。例句、測驗和故事是另外寫的，不是課本原文。</p>
          <p>進度只存在這台裝置。我們不放廣告、不用 cookie、不收集個人資料；網站主機會做不含個人資料的流量統計。</p>
        </div>
      </section>
      <div className="about-links">
        <div className="r1-about-mobile-cast" aria-hidden="true">
          <Art id="ui/stage-skins/map-kids-full" decorative />
          <Art id="ui/stage-skins/settings-girl" decorative />
        </div>
        <h2 className="term-title about-hold-heading" ref={sources} tabIndex={-1}>資料來源連結（家長長按 <span className="about-hold-duration">2 秒</span>開啟）</h2>
        {LINKS.map((l) => (
          <button
            key={l.url}
            type="button"
            className={`about-link-btn${holdingUrl === l.url ? ' holding' : ''}`}
            data-testid="about-link"
            data-url={l.url}
            aria-label={`${l.label}，家長長按 2 秒開啟`}
            onPointerDown={() => startHold(l.url)}
            onPointerUp={endHold}
            onPointerLeave={() => {
              if (timer.current) clearTimeout(timer.current);
              setHoldingUrl('');
            }}
            onPointerCancel={() => { if (timer.current) clearTimeout(timer.current); timer.current = null; setHoldingUrl(''); }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="about-link-label"><Art id="ui/book" decorative /> {l.label}</span>
            <span className="about-link-note">{l.note}</span>
          </button>
        ))}
      </div>
      <button type="button" className="r1-about-confirm" onClick={onBack}>確認</button>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
