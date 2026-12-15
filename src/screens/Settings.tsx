import { useEffect, useState } from 'react';
import type { StrokeSpeed, Hand, Settings as SettingsType, VoiceSpeed } from '../settings/settings';
import { hasTaiwanVoice, say } from '../speech/say';
import { Art } from '../art/Art';
import './clay-settings.css';

/** 設定：注音顯示、語音開關與速度、慣用手。 */
export function Settings({
  settings,
  onChange,
  onBack,
}: {
  settings: SettingsType;
  onChange: (s: SettingsType) => void;
  onBack: () => void;
}) {
  const [voiceOffNotice, setVoiceOffNotice] = useState(false);
  const [twVoice, setTwVoice] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => setTwVoice(hasTaiwanVoice());
    check();
    window.speechSynthesis?.addEventListener?.('voiceschanged', check);
    const t = setTimeout(check, 800);
    return () => {
      clearTimeout(t);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
    };
  }, []);

  const toggle = (key: 'zhuyin' | 'voice') => {
    if (key === 'voice') setVoiceOffNotice(false);
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <main className="screen settings-screen clay-settings">
      <header className="topbar">
        <button type="button" className="round-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title"><Art id="ui/stage-skins/settings-title" decorative /><span>設定</span></h1>
        <span className="topbar-spacer" />
      </header>

      <Art id="ui/stage-skins/settings-girl" className="clay-settings-girl" decorative />
      <section className="settings-list">
        <Art id="ui/stage-skins/settings-panel" className="clay-settings-panel" decorative />
        <div className="setting-row">
          <span className="setting-label">注音顯示</span>
          <button
            type="button"
            className={`toggle-btn${settings.zhuyin ? ' toggle-on' : ''}`}
            data-testid="setting-zhuyin"
            aria-pressed={settings.zhuyin}
            onClick={() => toggle('zhuyin')}
          >
            {settings.zhuyin && <Art id="ui/stage-skins/settings-toggle-on" className="clay-switch-skin" decorative />}
            <span className="clay-switch-label">{settings.zhuyin ? '開' : '關'}</span>
          </button>
        </div>

        <div className="setting-row">
          <span className="setting-label">語音</span>
          <button
            type="button"
            className={`toggle-btn${settings.voice ? ' toggle-on' : ''}`}
            data-testid="setting-voice"
            aria-pressed={settings.voice}
            onClick={() => toggle('voice')}
          >
            {settings.voice && <Art id="ui/stage-skins/settings-toggle-on" className="clay-switch-skin" decorative />}
            <span className="clay-switch-label">{settings.voice ? '開' : '關'}</span>
          </button>
        </div>

        <div className="setting-row">
          <span className="setting-label">語音速度</span>
          <div className="setting-options" role="group" aria-label="語音速度">
            {(
              [
                ['slow', '慢'],
                ['mid', '中'],
                ['fast', '快'],
              ] as [VoiceSpeed, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={`option-btn${settings.speed === v ? ' option-on' : ''}`}
                data-testid={`setting-speed-${v}`}
                aria-pressed={settings.speed === v}
                onClick={() => onChange({ ...settings, speed: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">筆順速度</span>
          <div className="setting-options" role="group" aria-label="筆順速度">
            {(
              [
                ['slow', '慢'],
                ['mid', '中'],
                ['fast', '快'],
              ] as [StrokeSpeed, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={`option-btn${settings.strokeSpeed === v ? ' option-on' : ''}`}
                data-testid={`setting-stroke-speed-${v}`}
                aria-pressed={settings.strokeSpeed === v}
                onClick={() => onChange({ ...settings, strokeSpeed: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">慣用手</span>
          <div className="setting-options" role="group" aria-label="慣用手">
            {(
              [
                ['left', '左手'],
                ['right', '右手'],
              ] as [Hand, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                className={`option-btn${settings.hand === v ? ' option-on' : ''}`}
                data-testid={`setting-hand-${v}`}
                aria-pressed={settings.hand === v}
                onClick={() => onChange({ ...settings, hand: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">試聽</span>
          <button type="button" className="big-btn" onClick={() => {
            if (!settings.voice) { setVoiceOffNotice(true); return; }
            say('拍，拍手的拍');
          }}>
            <Art id="ui/speaker" alt="喇叭" decorative /> 念一次
          </button>
        </div>

      </section>
      {voiceOffNotice && <p className="voice-note settings-voice-help" role="status">語音已關閉，打開「語音」就能試聽。</p>}

      {twVoice === false && (
        <details className="voice-note settings-voice-help" data-testid="voice-note">
          <summary>台灣語音安裝方法</summary>
          <p>這台裝置還沒有台灣國語聲音，念出來可能不標準。</p>
          <p>iPad：設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 →「中文（台灣）美佳」。Android 可在系統文字轉語音設定安裝中文（台灣）語音。</p>
        </details>
      )}
    </main>
  );
}
