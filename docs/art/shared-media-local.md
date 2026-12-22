# 國小認字寫字共用媒體本機驗證（看板 #820）

此改動只提供本機 canary；旗標未設定就是 OFF。不要在正式環境設定旗標。既有發佈程式、工作流程、伺服器設定、快取與清理政策都不變。幼稚園ㄅㄆㄇ與國小認字寫字各用自己的共用目錄，不跨 App 共用，也不刪仍有版本參照的物件。

```sh
npm ci
npm test
build=elem-canary-1
dist=$(mktemp -d)
stage=$(mktemp -d)
http=$(mktemp -d)
VITE_CW_SHARED_MEDIA=1 npm run build -- --base "/AiHankApps/chinesewords/b/$build/" --outDir "$dist"
node scripts/cw-shared-media-stage.mjs init --root "$stage"
node scripts/cw-shared-media-stage.mjs pack --root "$stage" --dist "$dist" --build "$build" --shared-media
node scripts/cw-shared-media-stage.mjs verify --root "$stage" --build "$build"
node scripts/cw-shared-media-stage.mjs activate --root "$stage" --build "$build"
mkdir -p "$http/AiHankApps"
ln -s "$stage" "$http/AiHankApps/chinesewords"
python3 -m http.server 4294 --bind 127.0.0.1 --directory "$http"
```

打開 `http://127.0.0.1:4294/AiHankApps/chinesewords/?qa=1#/`。OFF 對照組改用未設旗標的 build，pack 不加 `--shared-media`；兩組用不同暫存目錄和 port。ON 的編譯標記包含實際 App 與 base，須和 staging 宣告的版本一致，非迴路瀏覽器或未指定版本的 base 不會開啟。OFF 不讀共用媒體清單。

只有實際建置中的 `art/**/*.webp`、`voice/**/*.mp3`、`voice/**/*.mp3.b64` 以 SHA-256 內容命名。教材與語音索引、教育部 `audio/**`、其他檔案仍帶版本路徑。對照清單包含每個已放行課程和共用語音索引；未收錄的句子可走原本的朗讀，但索引故障、已收錄媒體錯誤或必要映射缺失不會退回到舊路徑或用朗讀遮掩。

用相同暫存區打包第二個 build ID；內容未變就沿用原網址。驗證後才可切換；要回滾就對舊 ID 再 `verify` 和 `activate`，不清除任何版本可能需要的物件。檔案移出版本路徑不等同上線速度變快：ON 首次載入還需要版本的完整媒體索引，應先驗證冷啟動成本，不能用本機結果推估手機連線或正式部署。
