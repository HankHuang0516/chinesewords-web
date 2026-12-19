import { useEffect, useRef, useState } from 'react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CONTACT_MAX,
  FEEDBACK_MESSAGE_MAX,
  alreadySent,
  newClientId,
  queuedFeedbackCount,
  readBuildHash,
  scheduleFlush,
  submitFeedback,
  validateFeedback,
  type FeedbackCategory,
} from '../feedback/feedback';
import { useDismissOutside } from './dismiss-outside';
import './parent-feedback.css';

/** 看板 #384：家長頁意見回饋入口與表單（純文字入口、按鈕 ≥56px、點外關閉不誤觸）。
 * 送自有中樞；失敗保留內容背景自動重送，畫面不出現「重試」。 */
export function ParentFeedback({ app, appName }: { app: string; appName: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('內容錯誤');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'queued' | 'duplicate'>('idle');
  const [error, setError] = useState('');
  const sheetRef = useRef<HTMLDivElement>(null);
  useDismissOutside(open, sheetRef, () => setOpen(false));

  useEffect(() => {
    if (queuedFeedbackCount() > 0) scheduleFlush(1000);
  }, []);

  const send = async () => {
    const problem = validateFeedback(message, contact);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setStatus('sending');
    const payload = {
      app,
      category,
      message: message.trim(),
      contact: contact.trim() || undefined,
      build: await readBuildHash(),
      route: window.location.hash || '#/parent',
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      website,
      clientId: newClientId(),
    };
    if (alreadySent(payload)) {
      setStatus('duplicate');
      return;
    }
    const delivered = await submitFeedback(payload);
    setStatus(delivered ? 'sent' : 'queued');
    if (delivered) {
      setMessage('');
      setContact('');
    }
  };

  return (
    <section className="parent-feedback-entry">
      <button
        type="button"
        className="big-btn ui-primary-btn parent-feedback-open"
        data-ui="primary-btn"
        data-testid="btn-parent-feedback"
        onClick={() => {
          setStatus('idle');
          setOpen(true);
        }}
      >
        意見回饋
      </button>
      <p className="parent-feedback-hint">內容、聲音或操作有問題，或想給我們建議，點這裡告訴我們。</p>

      {open && (
        <div className="parent-feedback-backdrop">
          <div
            ref={sheetRef}
            className="parent-feedback-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`${appName}意見回饋`}
            data-testid="parent-feedback-sheet"
          >
            <h2>意見回饋</h2>
            {status === 'sent' || status === 'duplicate' ? (
              <>
                <p role="status" data-testid="parent-feedback-done">
                  {status === 'sent' ? '收到了，謝謝你！我們會看每一則。' : '這一則剛剛已經送到了，謝謝你！'}
                </p>
                <button type="button" className="big-btn ui-primary-btn parent-feedback-btn" data-ui="primary-btn" onClick={() => setOpen(false)}>
                  關閉
                </button>
              </>
            ) : (
              <>
                <div className="parent-feedback-categories" role="radiogroup" aria-label="回饋分類">
                  {FEEDBACK_CATEGORIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={category === item}
                      className={`parent-feedback-category${category === item ? ' is-selected' : ''}`}
                      data-testid={`feedback-category-${item}`}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <label className="parent-feedback-field">
                  想告訴我們的事
                  <textarea
                    value={message}
                    maxLength={FEEDBACK_MESSAGE_MAX + 100}
                    rows={5}
                    data-testid="feedback-message"
                    placeholder="例如：第幾課哪個字、聲音或操作出了什麼問題"
                    onChange={(event) => setMessage(event.target.value)}
                  />
                </label>
                <label className="parent-feedback-field">
                  聯絡方式（選填，想收到回覆再填）
                  <input
                    value={contact}
                    maxLength={FEEDBACK_CONTACT_MAX + 20}
                    data-testid="feedback-contact"
                    autoComplete="email"
                    onChange={(event) => setContact(event.target.value)}
                  />
                </label>
                {/* 蜜罐：真人看不到也不會填。 */}
                <label className="parent-feedback-honeypot" aria-hidden="true">
                  網站
                  <input value={website} tabIndex={-1} autoComplete="off" onChange={(event) => setWebsite(event.target.value)} />
                </label>
                <p className="parent-feedback-note">
                  送出時會自動附上 App 名稱、版本、目前頁面和裝置尺寸，方便我們找問題。不用填孩子的姓名，我們也不會收集學習進度。
                </p>
                {error && (
                  <p role="alert" data-testid="feedback-error">
                    {error}
                  </p>
                )}
                {status === 'queued' && (
                  <p role="status" data-testid="feedback-queued">
                    現在送不出去，網路好像連不上。你寫的內容還在，恢復連線後會自動接著送，不用重新寫。
                  </p>
                )}
                <div className="parent-feedback-actions">
                  <button
                    type="button"
                    className="big-btn ui-primary-btn parent-feedback-btn"
                    data-ui="primary-btn"
                    data-testid="feedback-submit"
                    disabled={status === 'sending'}
                    onClick={() => void send()}
                  >
                    {status === 'sending' ? '送出中…' : '送出'}
                  </button>
                  <button type="button" className="big-btn ui-primary-btn parent-feedback-btn" data-ui="primary-btn" onClick={() => setOpen(false)}>
                    取消
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
