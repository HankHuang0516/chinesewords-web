// 看板 #177 反例 fixture：舊的換行遮擋版面必須被新檢查抓到（能失敗的檢查），
// 修好的單行版面必須 0 筆。用法：node scripts/audit-nowrap-fixture.cjs
// 結束碼 0＝舊版有 UI文字換行＋可點被蓋住、修好版 0 筆；1＝檢查失效。
const path = require('path'), fs = require('fs'), os = require('os');
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(path.dirname(fs.realpathSync(path.join(os.homedir(), '.local/share/aihankapps-report-runner/pw/package.json'))), 'node_modules/playwright')); }
const { auditInPage } = require('./audit-overflow.cjs');
const CHANNEL = process.env.AUDIT_CHANNEL === 'none' ? undefined : process.env.AUDIT_CHANNEL;

// 舊版面：標題容器被夾窄換 2 行、撐高的標題 pill 蓋住下一步、結果鈕字被擠成直排
const OLD = `<!doctype html><html lang="zh-Hant"><body style="margin:0;font-family:sans-serif">
<main style="position:relative;width:360px;height:640px">
  <h1 class="map-title" style="position:absolute;left:68px;top:40px;width:152px;margin:0;padding:8px 16px;box-sizing:border-box;font-size:24px;background:#fff7dd;border-radius:999px">「一」看筆順、寫一寫</h1>
  <div style="position:absolute;left:28px;top:150px;width:304px;height:120px;background:#fff7dd;border-radius:24px"></div>
  <button data-testid="btn-next" style="position:absolute;right:16px;bottom:16px;width:120px;height:56px;font-size:20px">下一步</button>
  <div style="position:absolute;left:28px;bottom:16px;width:304px;height:90px;background:#fff7dd;border-radius:24px"></div>
  <button style="position:absolute;left:16px;top:300px;width:70px;height:70px;font-size:16px"><span>再玩一次</span></button>
  <!-- #177 退回三處舊版面：家長頁課名（捲動下方）、關於頁標題、福利社面板標題換行 -->
  <section class="parent-lesson" style="position:absolute;left:12px;top:390px;width:336px">
    <h2 class="parent-lesson-title" style="margin:0;font-size:24px"><button style="width:96px;height:44px">展開</button>第 8 課〈妹妹的紅雨鞋〉</h2>
  </section>
  <h2 class="term-title about-hold-heading" style="position:absolute;left:12px;top:480px;width:281px;margin:0;font-size:24px">資料來源連結（家長長按 2 秒開啟）</h2>
  <section class="clay-support-dialog" style="position:absolute;left:12px;top:512px;width:320px;margin:0;padding:16px;box-sizing:border-box">
    <h2 style="margin:0;font-size:24px">加入兩隻小豬福利社了嗎？謝謝您的支持！</h2>
  </section>
</main></body></html>`;

// 修好版面：標題獨立一列全寬單行、下一步整顆可點、結果鈕寬度 auto 字單行
const FIXED = `<!doctype html><html lang="zh-Hant"><body style="margin:0;font-family:sans-serif">
<main style="position:relative;width:360px;height:640px">
  <h1 class="map-title" style="position:absolute;left:28px;top:54px;width:304px;margin:0;padding:8px;box-sizing:border-box;font-size:24px;white-space:nowrap;text-align:center;background:#fff7dd;border-radius:999px">「一」看筆順、寫一寫</h1>
  <button data-testid="btn-next" style="position:absolute;right:16px;bottom:16px;width:120px;height:56px;font-size:20px;white-space:nowrap">下一步</button>
  <button style="position:absolute;left:16px;top:300px;width:auto;height:70px;font-size:16px;white-space:nowrap"><span style="white-space:nowrap">再玩一次</span></button>
  <section class="parent-lesson" style="position:absolute;left:12px;top:390px;width:336px">
    <h2 class="parent-lesson-title" style="margin:0;font-size:18px;white-space:nowrap;display:flex;gap:8px;align-items:center"><button style="width:auto;height:44px;white-space:nowrap">展開</button>第 8 課〈妹妹的紅雨鞋〉</h2>
  </section>
  <h2 class="term-title about-hold-heading" style="position:absolute;left:12px;top:480px;width:281px;margin:0;font-size:16px;white-space:nowrap">資料來源連結（家長長按 2 秒開啟）</h2>
  <section class="clay-support-dialog" style="position:absolute;left:12px;top:512px;width:320px;margin:0;padding:16px;box-sizing:border-box">
    <h2 style="margin:0;font-size:16px;white-space:nowrap">加入兩隻小豬福利社了嗎？謝謝您的支持！</h2>
  </section>
</main></body></html>`;

(async () => {
  const browser = await pw.chromium.launch(CHANNEL ? { channel: CHANNEL } : {});
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const run = async (html) => { await page.setContent(html); await page.waitForTimeout(100); return page.evaluate(auditInPage); };
  const oldFindings = await run(OLD);
  const fixedFindings = await run(FIXED);
  await browser.close();
  const kinds = (f) => [...new Set(f.map((x) => x.kind))];
  console.log('舊版面 findings:', JSON.stringify(oldFindings, null, 1));
  console.log('修好版面 findings:', JSON.stringify(fixedFindings));
  const wrapWhats = oldFindings.filter((f) => f.kind === 'UI文字換行').map((f) => f.what).join(' ');
  const oldFails = kinds(oldFindings).includes('UI文字換行') && kinds(oldFindings).includes('可點被蓋住')
    && wrapWhats.includes('parent-lesson-title') && wrapWhats.includes('about-hold-heading') && wrapWhats.includes('福利社');
  const fixedPasses = fixedFindings.length === 0;
  console.log(`反例結果：舊版必須失敗=${oldFails ? '有失敗（正確）' : '沒抓到（檢查失效）'}；修好版 0 筆=${fixedPasses}`);
  process.exit(oldFails && fixedPasses ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(3); });
