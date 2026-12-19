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

// QA 版（?qa=1）：注入 noindex,nofollow、title 加「（QA）」；正式模式不做事。
applyQaDocumentMarks();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
