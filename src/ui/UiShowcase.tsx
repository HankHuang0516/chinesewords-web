import { Card, Chip, Choice, IconButton, Panel, PrimaryButton, SecondaryButton } from './components';

/* 元件展示入口 #/ui-showcase（看板 #153）：驗的人在 6 種螢幕量 A/B/C/E/F。
   圖示用形狀占位，正式頁面換黏土圖（規格第 5 節）。 */
function Shape({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  );
}

export function UiShowcase() {
  return (
    <main className="ui-showcase" data-testid="ui-showcase">
      <div className="ui-showcase-inner">
        <h1>共用元件展示</h1>
        <p>尺寸照 docs/UI-SPEC.md；這一頁給驗的人量字級、圓角、顏色、同類同大、字不出框與點擊範圍。</p>

        <h2>圓形圖示鈕</h2>
        <div className="ui-showcase-row">
          <IconButton aria-label="返回"><Shape d="M15 4 L7 12 L15 20 Z" /></IconButton>
          <IconButton aria-label="首頁"><Shape d="M12 3 L22 12 L18 12 L18 21 L6 21 L6 12 L2 12 Z" /></IconButton>
          <IconButton aria-label="設定"><Shape d="M12 2 a10 10 0 1 0 0.01 0 Z" /></IconButton>
          <IconButton aria-label="下一頁"><Shape d="M9 4 L17 12 L9 20 Z" /></IconButton>
        </div>

        <h2>主要與次要按鈕</h2>
        <div className="ui-btn-row">
          <PrimaryButton>下一步</PrimaryButton>
          <SecondaryButton>再想想</SecondaryButton>
        </div>
        <div className="ui-btn-row">
          <PrimaryButton>開始</PrimaryButton>
          <SecondaryButton>確定</SecondaryButton>
        </div>

        <h2>小膠囊鈕</h2>
        <div className="ui-showcase-row">
          <Chip>第一課</Chip>
          <Chip>三顆星</Chip>
          <Chip>看注音</Chip>
        </div>

        <h2>卡片與面板</h2>
        <Card>
          <div className="ui-char" data-ui="char">學</div>
          <p>課程卡內容，字都在框裡。</p>
          <span className="ui-xs">第 1 課 · 3 顆星</span>
        </Card>
        <Panel>
          <h2>提示面板</h2>
          <p>面板內距手機 16、平板電腦 24，圓角 20。</p>
        </Panel>

        <h2>答題選項</h2>
        <div className="ui-showcase-grid">
          <Choice>蘋果</Choice>
          <Choice state="selected">香蕉</Choice>
          <Choice state="ok">答對了</Choice>
          <Choice state="warn">差一點</Choice>
          <Choice state="bad">再試一次</Choice>
          <Choice state="locked" disabled>鎖住了</Choice>
        </div>
      </div>
    </main>
  );
}
