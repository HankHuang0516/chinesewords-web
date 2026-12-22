import { artMediaUrl } from '../media/shared-media';
import { useLayoutEffect, useRef, useState } from 'react';
import { say } from '../speech/say';
import { Art } from '../art/Art';
import './clay-about.css';

const STAGE_ART = 'art/ui/stage-skins/';

const LINKS: { label: string; url: string; note: string }[] = [
  {
    label: '教育部《國語注音符號手冊》（讀音音檔、筆畫數）',
    url: 'https://language.moe.gov.tw/001/Upload/files/SITE_CONTENT/M0001/deploy/index.html',
    note: '注音符號的讀音使用手冊所附音檔（創用 CC 姓名標示 4.0 國際），筆畫數依手冊說明表',
  },
  {
    label: 'Hanzi Writer（筆順動畫）',
    url: 'https://github.com/chanind/hanzi-writer',
    note: '筆順動畫與描寫判定（MIT 授權）',
  },
];

/** 關於頁：資料來源、隱私；外部連結要家長長按 2 秒才打得開（WEB-PLAN 第 10 節）。 */
export function About({ onBack }: { onBack: () => void }) {
  const [toast, setToast] = useState('');
  const [holdingUrl, setHoldingUrl] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);

  useLayoutEffect(() => {
    // The home list and this page share a document; don't carry the list's scroll offset.
    window.scrollTo(0, 0);
  }, []);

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
        <button type="button" className="round-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title">
          <picture aria-hidden="true">
            <source media="(max-width: 640px)" srcSet={artMediaUrl(`${STAGE_ART}about-title-mobile.webp`)} />
            <img src={artMediaUrl(`${STAGE_ART}about-title-ipad.webp`)} alt="" />
          </picture>
          <span>關於</span>
        </h1>
        <span className="topbar-spacer" />
      </header>

      <section className="about-list">
        <div className="about-box">
          <p>
            <strong>幼稚園ㄅㄆㄇ</strong>的資料來源與致謝：教育部、Hanzi
            Writer。注音符號的讀音是教育部《國語注音符號手冊》所附的音檔，筆畫數依手冊說明表，筆順字形是自己畫的。
          </p>
          <p>隱私：進度只存在這台裝置。我們不放廣告、不用 cookie、不收集個人資料；網站主機會做不含個人資料的流量統計。</p>
          <p data-testid="about-build-time">這一版的更新時間：{__BUILD_TIME__}</p>
        </div>

        <h2 className="term-title">資料來源連結（家長長按 2 秒開啟）</h2>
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
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="about-link-label"><Art id="ui/arrow-right" decorative /> {l.label}</span>
            <span className="about-link-note">{l.note}</span>
          </button>
        ))}
      </section>
      {toast && (
        <div className="toast" role="status" data-testid="toast" onClick={() => setToast('')}>
          {toast}
        </div>
      )}
    </main>
  );
}
