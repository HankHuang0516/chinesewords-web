import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './kids-accessibility.css';
import './screens/clay-round-one.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
