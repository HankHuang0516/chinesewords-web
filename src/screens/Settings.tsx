import { useEffect, useRef, useState } from 'react';
import type { StrokeSpeed, Hand, Settings as SettingsType, VoiceSpeed, VoiceVolume } from '../settings/settings';
import { hasVivianVoice } from '../speech/voice-library';
import { hasTaiwanVoice, say } from '../speech/say';
import { Art } from '../art/Art';
import './clay-settings.css';
import './r3-settings.css';
import { useDismissOutside } from '../components/dismiss-outside';

/** 設定：注音顯示、語音開關與速度、慣用手。 */
export function Settings({
  settings,
  onChange,
  settingsError,
  onBack,
}: {
  settings: SettingsType;
  onChange: (patch: Partial<Omit<SettingsType, 'version'>>) => void;
  settingsError?: boolean;
  onBack: () => void;
}) {
  const [voiceOffNotice, setVoiceOffNotice] = useState(false);
  const [twVoice, setTwVoice] = useState<boolean | null>(null);
  const voiceOffRef = useRef<HTMLParagraphElement>(null);
  // 看板 #203：語音提示點外消失且不誤觸底下。
  useDismissOutside(voiceOffNotice, voiceOffRef, () => setVoiceOffNotice(false));
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const recorded = await hasVivianVoice();
      if (alive) setTwVoice(recorded || hasTaiwanVoice());
    };
    check();
    window.speechSynthesis?.addEventListener?.('voiceschanged', check);
    const t = setTimeout(check, 800);
    return () => {
      alive = false;
      clearTimeout(t);
      window.speechSynthesis?.removeEventListener?.('voiceschanged', check);
    };
  }, []);

  const toggle = (key: 'zhuyin' | 'voice') => {
    if (key === 'voice') setVoiceOffNotice(false);
    onChange({ [key]: !settings[key] });
  };

  return (
    <main className="screen settings-screen clay-settings">
      <header className="topbar">
        <button type="button" className="round-btn ui-icon-btn" data-ui="icon-btn" aria-label="回首頁" onClick={onBack}>
          <Art id="ui/stage-skins/back" decorative />
        </button>
        <h1 className="map-title"><Art id="ui/stage-skins/settings-title" decorative /><span>設定</span></h1>
        <span className="topbar-spacer" />
      </header>

      <Art id="ui/stage-skins/settings-girl" className="clay-settings-girl" decorative />
      <section className="settings-list r2-settings-list" aria-label="學習設定">
        <Art id="ui/stage-skins/settings-panel" className="clay-settings-panel" decorative />
        {settingsError && <p role="status">設定暫時無法儲存或讀取，原有設定未變更。</p>}
        <div className="setting-row r2-speed-row">
          <span className="setting-label"><Art id="ui/stage-skins/r2-settings-megaphone" decorative />語音速度</span>
          <div className="setting-options" role="group" aria-label="語音速度">
            <Art id="ui/stage-skins/settings-slider-track" decorative className="r2-settings-track" />
            <Art id="ui/stage-skins/settings-slider-knob" decorative className={`r2-settings-knob r2-settings-knob-${settings.speed}`} />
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
                onClick={() => onChange({ speed: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="r4-settings-sound">
        <div className="setting-row r4-settings-voice">
          <span className="setting-label"><Art id="ui/stage-skins/r2-settings-headphones" decorative />語音</span>
          <button
            type="button"
            className={`toggle-btn${settings.voice ? ' toggle-on' : ''}`}
            data-testid="setting-voice"
            aria-pressed={settings.voice} aria-label="語音"
            onClick={() => toggle('voice')}
          >
            <Art id={settings.voice ? 'ui/stage-skins/settings-toggle-on' : 'ui/stage-skins/settings-toggle-off'} className="clay-switch-skin" decorative />
            <span className="clay-switch-label">{settings.voice ? '開' : '關'}</span>
          </button>
        </div>

        <div className="setting-row r4-settings-volume">
          <span className="setting-label">音量</span>
          <div className="setting-options" role="group" aria-label="語音音量">
            {([['quiet', '小'], ['normal', '中'], ['loud', '大']] as [VoiceVolume, string][]).map(([v, label]) => (
              <button key={v} type="button" className={`option-btn${settings.volume === v ? ' option-on' : ''}`}
                data-testid={`setting-volume-${v}`} aria-pressed={settings.volume === v}
                onClick={() => onChange({ volume: v })}>{label}</button>
            ))}
          </div>
        </div>
        </div>

        <div className="setting-row r3-settings-zhuyin">
          <span className="setting-label">注音顯示</span>
          <button
            type="button"
            className={`toggle-btn${settings.zhuyin ? ' toggle-on' : ''}`}
            data-testid="setting-zhuyin"
            aria-pressed={settings.zhuyin} aria-label="注音顯示"
            onClick={() => toggle('zhuyin')}
          >
            <Art id={settings.zhuyin ? 'ui/stage-skins/settings-toggle-on' : 'ui/stage-skins/settings-toggle-off'} className="clay-switch-skin" decorative />
            <span className="clay-switch-label">{settings.zhuyin ? '開' : '關'}</span>
          </button>
        </div>

        <div className="setting-row r3-settings-stroke">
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
                onClick={() => onChange({ strokeSpeed: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row r3-settings-hand">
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
                onClick={() => onChange({ hand: v })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="r2-settings-listen">
          <button type="button" className="big-btn ui-primary-btn r2-settings-listen-btn" data-ui="primary-btn" onClick={() => {
            if (!settings.voice) { setVoiceOffNotice(true); return; }
            say('拍，拍手的拍');
          }}>
            <Art id="ui/stage-skins/r2-settings-orange" decorative /><span>念一次</span>
          </button>
        </div>

      </section>
        {voiceOffNotice && <p ref={voiceOffRef} className="voice-note settings-voice-help" role="status">語音已關閉，打開「語音」就能試聽。</p>}

        {twVoice === false && (
          <div className="voice-note" data-testid="voice-note">
            <p>這台裝置還沒有台灣國語聲音，念出來可能不標準。</p>
            <p>
              iPad 安裝方法：設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 →「中文（台灣）美佳」。
            </p>
          </div>
        )}
    </main>
  );
}
