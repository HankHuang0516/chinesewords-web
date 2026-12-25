/** 裝台灣國語聲音的步驟：先收著，點「怎麼安裝」才展開。 */
export function VoiceHelp() {
  return (
    <details className="voice-help" data-testid="voice-help">
      <summary>怎麼安裝</summary>
      <ul>
        <li><strong>iPhone、iPad</strong>：設定 → 輔助使用 → 朗讀內容 → 聲音 → 中文 →「中文（台灣）」的「美佳」。</li>
        <li><strong>Android 手機、平板</strong>：設定裡搜尋「文字轉語音」→ 安裝語音資料 → 中文（台灣）。</li>
        <li><strong>Mac 電腦</strong>：系統設定 → 輔助使用 → 朗讀內容 → 系統聲音 → 管理聲音 → 中文（台灣）的「美佳」。</li>
        <li><strong>Windows 電腦</strong>：設定 → 時間與語言 → 語音 → 新增語音 → 中文（繁體，台灣）。</li>
      </ul>
      <p>裝好以後，關掉這一頁再打開一次。</p>
    </details>
  );
}
