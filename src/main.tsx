import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './ui/tokens.css';
import './ui/components.css';
import './kids-accessibility.css';
import './screens/clay-round-one.css';
import './screens/clay-nowrap.css';
import { applyQaDocumentMarks } from './support/qa-mode';
import { initEvents } from './support/events';
import { loadSharedMedia, sharedMediaEnabled } from './media/shared-media';

// QA 版（?qa=1）：注入 noindex,nofollow、title 加「（QA）」；正式模式不做事。
applyQaDocumentMarks();

function render() {
  // 匿名使用事件（看板 #383）：?qa=1 時一個都不送。
  initEvents();

  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

if (sharedMediaEnabled) {
  void loadSharedMedia().then(render, (error: unknown) => {
    console.error(error);
    document.getElementById('root')!.textContent = '共用媒體預覽無法載入。';
  });
} else render();
