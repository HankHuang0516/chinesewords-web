# ui/link、ui/info 素材來源（看板 #444）

- `public/art/ui/link.webp.b64`、`public/art/ui/info.webp.b64`：AI 生成 3D 黏土風圖示（連結符號、資訊符號），去背後 256×256 WebP，分別 9274、10564 bytes（manifest 上限 20480）。
- 二進位以 .b64 文字入庫；合併後由值班 assets.decode（prefix public/art/）解碼為 `link.webp`、`info.webp`，部署後同一請求應回 200。
- 不複製教科書圖文。
