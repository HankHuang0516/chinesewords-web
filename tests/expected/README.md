# 每出版社＋年級預期檔（看板 #324）

新增一個出版社年級內容時，只新增本目錄一檔 `<publisher>-g<grade>.json`，
欄位：publisher、grade、lessons、chars、strokes、words、sentences、quizItems、storyPages。
不要改 board183／board209 測試的共用總數行。缺檔、多檔、重複 id 都會讓測試失敗。
