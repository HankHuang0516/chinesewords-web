# SEO 評估：國小認字寫字＋幼稚園ㄅㄆㄇ（看板 #86，2026-12-16 實查）

Hank 原話（中樞 #17/#19）：「這兩款評估補SEO」「並且以後的更新都要自動補SEO」。
原則：不買廣告、不加 analytics/tracker、不蒐集兒童個資、不改玩法與畫面、不自行部署。

## 實查證據（2026-12-16 直接抓正式站 HTML）

| 項目 | 國小認字寫字 https://eclawbot.com/AiHankApps/chinesewords/ | 幼稚園ㄅㄆㄇ https://eclawbot.com/AiHankApps/bpmf/ |
|---|---|---|
| HTTP | 200，1,258 bytes；無斜線版 301 到斜線版 | 200，1,147 bytes |
| html lang | `zh-Hant-TW` ✅ | `zh-Hant-TW` ✅ |
| title | 「國小認字寫字」（6 字，偏短、無關鍵字尾） | 「幼稚園ㄅㄆㄇ」（6 字，同上） |
| description | ✅ 65 字：「國小認字寫字：6～7 歲小朋友自己玩的認字網站，看筆順、照著寫、拼詞拼句、小測驗、故事書。進度只存在這台裝置，沒有廣告、沒有追蹤。」 | ✅ 42 字：「幼稚園ㄅㄆㄇ：幼兒園到小一的小朋友自己玩的注音符號網站，看筆順、照著寫、聽音選符號。」 |
| canonical | ❌ 缺 | ❌ 缺 |
| OG / Twitter card | ❌ 全缺（分享到 LINE/FB 沒有標題圖卡保證） | ❌ 全缺 |
| JSON-LD | ❌ 缺 | ❌ 缺 |
| keywords meta | ❌ 缺（Google 不用，效益低） | ❌ 缺（同左） |
| SPA 可抓性 | body 只有 `<div id="root"></div>`，無 JS 的爬蟲只看到 title+description；Googlebot 實抓同樣 1,258 bytes 空殼 | 同左，空殼 |
| robots | 根目錄 robots.txt `Allow: /`，兩款未被擋 ✅；子路徑 robots.txt 404（爬蟲只看根目錄，無影響） | 同左 |
| sitemap | 根 sitemap.xml 11 個 URL，**兩款都沒收錄**；子路徑 sitemap.xml 404 | 同左 |
| PWA manifest/icons | ✅ 有（在 `b/<hash>/` 下） | ✅ 有（同左） |
| og:image 可用圖 | `icons/pwa-512.png` 穩定路徑 404，圖只在 `b/c81e1484f/icons/pwa-512.png`（hash 每次部署變） | 同左（`b/6b200dd76/…`） |

結論：基礎（lang/title/description/robots 允許）已不錯；缺的是分享卡（OG/Twitter）、canonical、結構化資料、sitemap 收錄、無 JS 內容。這幾項都是低風險技術項，不碰玩法畫面。

## 缺口效益排序與可執行清單

### 可直接做（本 PR 草稿已做，muse-13 審）
| # | 項目 | 改哪檔 | 工時 | 風險 |
|---|---|---|---|---|
| 1 | canonical＋OG＋Twitter card＋JSON-LD（WebApplication，免費、zh-Hant-TW） | 兩分支各 `index.html` | 已做 | 低：只加 head meta，不影響 PWA/離線/畫面；載入多約 1KB |
| 2 | noscript 標題＋一段介紹（SPA 空殼補可抓文字） | 兩分支各 `index.html` | 已做 | 低：有 JS 的使用者看不到，不改畫面 |
| 3 | `public/sitemap.xml`（收 canonical、lastmod） | 兩分支各新增 | 已做 | 中低：部署後實際路徑取決於 deploy 腳本怎麼放 dist（見下「要決定」2），放錯位置只是 404、不傷站 |
| 4 | 部署前自動檢查 `scripts/check-seo.mjs`＋`npm run check:seo`，並串進 `npm test` | 兩分支各新增＋`package.json` | 已做 | 低：純讀檔檢查；缺 title/description/canonical/OG/Twitter/JSON-LD/lang 或 sitemap 沒收 canonical 就 exit 1 擋下；og:image/noscript/lastmod 過期只警告 |

### 要 Hank／總指揮決定
| # | 項目 | 說明 | 工時 | 風險 |
|---|---|---|---|---|
| 1 | title 加關鍵字尾，如「國小認字寫字｜一年級國字筆順練習」「幼稚園ㄅㄆㄇ｜注音符號筆順練習」 | 公開文案，搜尋意圖更準；本 PR 先不改 title 原文 | 10 分鐘 | 低，但屬文案拍板 |
| 2 | sitemap/robots 正式收錄：根 sitemap.xml（EClaw repo）加兩款 URL；或 deploy 腳本把 `public/sitemap.xml` 放到 `/AiHankApps/chinesewords/sitemap.xml` 穩定路徑並在根 robots 加 Sitemap 行 | 根 sitemap 現在 11 URL 沒收兩款，這是被搜尋引擎發現的最大缺口；cw-deploy.sh/bpmf-deploy.sh 不在此 repo（tools/ 只有 build_lessons 等，search_code 兩 repo 皆 0 筆），需總指揮在部署端接 | 30–60 分鐘 | 低；改 EClaw 根 sitemap 要走 EClaw 流程 |
| 3 | og:image 穩定網址：deploy 時把 pwa-512 或專用分享圖複製到穩定路徑（如 `/AiHankApps/chinesewords/og.png`），再補 og:image meta | 現在圖在 `b/<hash>/`，寫死會在下次部署失效，所以本 PR 只警告不寫 | 30 分鐘 | 低 |
| 4 | 作品集頁 `/AiHankApps/` 本身 title「我的APP作品集」、無 description/OG | 兩款的入口頁，補 meta 對發現兩款有幫助；屬 EClaw 範圍 | 20 分鐘 | 低 |

### 不值得做／不要做
- meta keywords：Google 明確不用，本 PR 有加（無害）但不列效益。
- SSR/預渲染整站：SPA 內容是互動練習，沒有可索引的文章頁；成本高、風險大，noscript＋meta 已足夠。
- 每課/每字獨立 URL 頁面：現在是單頁 App，拆路由是大工程且影響 PWA/離線；若未來想吃「某字筆順」長尾搜尋再另案評估。
- analytics/tracker、廣告、兒童個資蒐集：明確不做（Hank 規則＋兒童 App）。

## 長期機制（之後每次更新自動補 SEO）
1. `scripts/check-seo.mjs` 已串進 `npm test`：CI 跑 test 就會擋缺 meta/sitemap 的版本。
2. 部署端：cw-deploy.sh、bpmf-deploy.sh 快檢各加一行 `node scripts/check-seo.mjs`（或 `npm run check:seo`），exit 非 0 就中止部署。這兩個腳本不在 chinesewords-web repo，需總指揮在部署機補上（估 10 分鐘）。
3. 新頁面/新課程/文案更新時：改 title/description 就同步 sitemap lastmod；檢查腳本會擋 sitemap 沒收 canonical、警告 lastmod 超過 90 天。
4. 風險：檢查誤擋正常部署（例如刻意改 canonical）——改版時同步改 index.html 與 sitemap 即可，錯誤訊息會指出缺哪項。

## 實跑紀錄
- 舊 index.html 跑 check-seo：exit 1，FAIL 9 項（canonical、og×5、twitter:card、JSON-LD、sitemap）。
- 新 index.html（兩款）：exit 0，僅 WARN og:image（待穩定網址）。
- npm test：私人 repo 無 git 憑證、本機無完整 checkout，vitest 未在本機跑（NOT_RUN）；check-seo 已實跑如上，CI 結果看 PR。
