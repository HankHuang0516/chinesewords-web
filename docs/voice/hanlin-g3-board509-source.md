# 翰林3兩句縮短例句語音來源登錄（看板 #509）

- 範圍：cw#311 兩例句縮短後重生成 2 段：hanlin-g3-a-l04-sent-28「釜底抽薪，先找真正原因。」、hanlin-g3-a-l11-sent-29「圖書館要安靜，別打擾別人。」舊音檔為原句，未沿用。
- 生成工具：gTTS（Google Text-to-Speech）lang=zh-TW，固定同一聲音，2026-12-20。未付費、未註冊帳號、未複製既有音檔。
- 規格：mp3 單聲道 24kHz，時長 4.176s／4.392s，大小 33408／35136 bytes；瀏覽器逐段實播 playing→ended 2/2。
- 登錄：docs/voice/manifest-additions-board453.json 同 id 更新 text/zhuyin，兩課 public/voice/<lesson>/index.json 同步；資產以原檔名 .mp3.b64 提交，合併前由值班 assets.decode（prefix public/voice/）還原覆蓋正式 mp3。
- 美術：沿用原圖 hanlin-g3-a-l04/zx5ro15.webp、hanlin-g3-a-l11/cxus82c.webp（#453 AI 黏土風原圖），docs/art/manifest.json 與 hanlin-g3-demand.json 同 id 更新 art 描述為縮短後例句，未新生成圖片。
