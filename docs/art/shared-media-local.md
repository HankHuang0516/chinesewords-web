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

## Explicit production-shaped build and local rehearsal

The normal build stays OFF. The `1` flag and flat v1 map remain a **loopback-only**
canary. A publisher must deliberately select `VITE_CW_SHARED_MEDIA=production`
with the exact versioned elementary base and use the corresponding staging mode.
Do not set that flag in an ordinary publisher environment. This source change
does not switch a live launcher or authorize a deployment.

```sh
id=elem820-prod1
dist="$(mktemp -d)"
stage="$(mktemp -d)"
VITE_CW_SHARED_MEDIA=production npm run build -- \
  --base "/AiHankApps/chinesewords/b/$id/" --outDir "$dist"
node scripts/cw-shared-media-stage.mjs init --root "$stage"
node scripts/cw-shared-media-stage.mjs pack --root "$stage" --dist "$dist" \
  --build "$id" --shared-media --production
node scripts/cw-shared-media-stage.mjs verify --root "$stage" --build "$id" --production
node scripts/cw-shared-media-stage.mjs activate --root "$stage" --build "$id" --production
node scripts/cw-shared-media-stage.mjs verify-export --root "$stage" --build "$id" --production
```

The v2 marker binds app, build, base, mode and audience. Runtime accepts v2
only at the exact HTTPS production origin or a loopback rehearsal. Its initial
`media-map.json` contains UI, backgrounds, lesson covers and a small number of
directly played prompts, plus a list of shard names; it does not contain every
exercise illustration or recording. The stage and export verifier cap the blocking
shell at 256 KiB before compression. `media-map/<scope>.json` files are loaded
only for the requested lesson or recording scope. Home does not preload common voice. Actual playback requests the selected
recording and its required map; lesson warm-up only loads the maps of its
warm list, even if another recording points across lesson scopes. Indexes, official `audio/`, and noneligible assets
remain versioned. Indexed playback that cannot find its mapped recording does
not silently switch to synthesized speech.

The builder checks the full partition against the versioned voice and content
indexes; `media-map-inventory.json` preserves map digests for verification after
export. Export verification checks the launcher, partition and every referenced
object, but does not replace the private exact-file stage seal or trusted Git
comparison for the rest of a published tree. Keep earlier build directories and
media objects. No garbage collection or activation of the official site is
performed by these commands.
