# 每出版社＋年級預期檔（看板 #324）

新增一個出版社年級內容時，只新增本目錄一檔 `<publisher>-g<grade>.json`，
欄位：publisher、grade、lessons、chars、strokes、words、sentences、quizItems、storyPages。
不要改 board183／board209 測試的共用總數行。缺檔、多檔、重複 id 都會讓測試失敗。

註：康軒二下（看板卡 1547，12 課）錄音未齊、ready:false（等看板卡 1544），
比照康軒四下不放預期檔；開放（ready:true）時新增 `kangxuan-g2.json`
（二下實數：lessons 12、chars 234、strokes 2556、words 468、sentences 234、
quizItems 240、storyPages 60），康軒二上（看板卡 1546）合併時再把二上實數加總進同一檔。
