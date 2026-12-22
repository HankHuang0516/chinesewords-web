# BPMF 共用媒體本機驗證（看板 #820）

這一版只供迴路位址上的臨時預覽。沒有改正式發布腳本、GitHub workflow、Railway、快取設定，沒有自動清理或刪除共用物件。預設不開旗標；**只在下方本機 build 指令設定 `VITE_CW_SHARED_MEDIA=1`，不要設定在正式發布環境。**

## 本機跑法

```sh
npm ci
npm test
release=bpmf-local-1
dist=$(mktemp -d)
stage=$(mktemp -d)
http=$(mktemp -d)
VITE_CW_SHARED_MEDIA=1 npm run build -- --base "/AiHankApps/bpmf/b/$release/" --outDir "$dist"
node scripts/cw-shared-media-stage.mjs init --root "$stage"
node scripts/cw-shared-media-stage.mjs pack --root "$stage" --dist "$dist" --build "$release" --shared-media
node scripts/cw-shared-media-stage.mjs verify --root "$stage" --build "$release"
node scripts/cw-shared-media-stage.mjs activate --root "$stage" --build "$release"
mkdir -p "$http/AiHankApps"
ln -s "$stage" "$http/AiHankApps/bpmf"
python3 -m http.server 4290 --bind 127.0.0.1 --directory "$http"
```

開啟 `http://127.0.0.1:4290/AiHankApps/bpmf/?qa=1#/`。旗標 OFF 的對照組改用未設旗標的 build、不加 `--shared-media` 的 pack，以及另一個臨時目錄和本機 port。OFF 不產生 marker、不要求媒體清單，網址與語音既有查詢參數照舊。

ON 的 marker 記錄實際編譯 base，必須與 staging build ID 完全相同。開站前驗證版本內的 `media-map.json`；無效或缺漏不改讀已搬走的舊檔。共用只涵蓋 `art/**/*.webp`、`voice/**/*.mp3` 和 `voice/**/*.mp3.b64`，內容雜湊命名且不加 query。程式、教材、語音索引和教育部 `audio/**` 仍留在版本內；索引正常但沒有對應詞時可用既有朗讀。已索引音檔或索引本身錯誤會暴露，不用朗讀掩蓋。

## 取證與回滾

代表例：`art/bg/home-phone.webp` 的 SHA-256 為 `825ae8e7fb0e3ad01b6b6a41be3efeb78ad87afe330ccbff3f9c8dd24be801ca`。可用 `shasum -a 256 "$dist/art/bg/home-phone.webp"` 核對清單與共用檔名。編譯另一個 build ID 後，沿用同一 stage 打包；內容不變時檔名不變。舊版本不刪除。如果要回滾，先 `verify`，再對舊 build ID 執行 `activate`。不要清掉其他版本仍引用的檔案。

本機 Chromium／WebKit 都走過首頁、圖像站、筆順 CSS 和陪伴錄音請求的 OFF／ON 對照。錄音只做技術驗證，不算實聽。
