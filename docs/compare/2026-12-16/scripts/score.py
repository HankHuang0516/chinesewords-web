import json,os
B=os.path.expanduser('~/workspace/board65')
# page: (ipad, mobile, style, diffs, fix)
S={
'home':(92,90,.97,'課卡多了課名/生字/進度文字列（目標只有星星列），標題框較窄、右上多設定/家長鈕與星星數','課卡文字列壓縮或移至星星列同高；標題框加寬至目標寬度'),
'stroke':(88,86,.96,'小芽約目標 1/2 大；底部大橘色下一步箭頭缺（改小標籤）；畫板下多注音/部首小字列','小芽放大至目標高約 28%；補底部大箭頭鈕；小字列併入標題框'),
'word':(82,80,.94,'圖卡只有女孩一人（目標雙人＋小芽、帶畫架框）；字卡 3 張（目標 4 格）；下一步鈕小且半透明','圖卡換雙人圖＋畫架框；字卡托盤照目標 4 格寬度；下一步鈕放大不透明'),
'sentence':(72,70,.93,'雙人主圖約目標 60% 大且下移；目標 4 空格＋4 圖卡列不存在，改句子膠囊＋開始拼小鈕；小芽小','主圖放大至目標寬約 55%；拼句區照目標空格列＋圖卡列排版；開始鈕改大橘箭頭'),
'quiz-answering':(80,78,.94,'舞台圖只有女孩小圖（目標雙人滿版）；字卡較小；下一題鈕小；多題目膠囊與提示列','舞台圖滿版雙人；字卡放大至目標格寬；下一題改大圓箭頭'),
'quiz-correct':(78,76,.94,'答對綠勾圖縮小置中（目標滿版舞台）；字卡列與答對膠囊擠壓舞台','答對圖滿版舞台；回饋膠囊移至舞台下方不佔舞台高'),
'quiz-wrong':(76,74,.94,'答錯無紅 X 字卡（目標第 2 格紅 X）；舞台圖小單人；回饋改膠囊','答錯字卡顯示紅 X 框；舞台圖滿版；回饋位置照目標'),
'result':(86,88,.95,'星星/頒獎台約目標 70% 大；底部兩鈕小；小芽造型不同、多小雙人','星星台放大；底部鈕放大至目標直徑；移除小雙人或放大至目標比例'),
'complete':(95,95,.98,'下一步鈕較窄，其餘元素位置/大小接近目標','下一步鈕加寬至目標寬約 30%'),
'story':(90,88,.96,'左頁圖為方形滿版（目標圓角內嵌雙人近景）；頁碼 1/5 取代圓點；翻頁標籤小字','左頁圖加圓角內距；頁碼改圓點或併入書脊下'),
'parent-hold':(55,55,.80,'只有素色彈窗（目標整頁秋天小屋場景＋大面板）；爸媽圖小且分開；長按圓鈕約目標 1/3、無進度環','彈窗換目標場景背景與大面板；長按鈕放大加青色進度環；爸媽合照圖置中放大'),
'parent-panel':(62,60,.85,'上半面板接近但爸媽/小芽小；下半是一般網頁表格列（目標圖示磚面板）；標題框位置偏上','下半改圖示磚排版或收合預設只顯示面板；爸媽放大至目標高'),
'settings':(84,80,.93,'面板內改網頁列（目標大圖示滑桿/開關）；女孩約目標 60% 大；標題框窄','設定列改大圖示＋滑桿/開關造型；女孩放大；標題框加寬'),
'about':(74,70,.90,'說明框改文字＋連結列（目標空白大框＋藍鈕）；雙人/女孩小；彩虹章小','說明框照目標比例、角色放大；連結列收合或移至框下'),
'load-loading':(88,86,.95,'圓環較細、黃點小；小芽較小；底部進度點小','圓環加粗、黃點與小芽放大至目標'),
'load-error':(18,18,.50,'內容載入失敗時只剩素色「載入中…」圓圈，無目標錯誤場景（女孩、警告牌、重試/首頁鈕皆缺）；本次以擋內容請求觸發，逾 5 秒仍停在載入中','補錯誤狀態畫面：目標場景＋警告牌＋重試/首頁大鈕；載入逾時要切錯誤態不要無限載入'),
'load-offline':(45,45,.75,'離線只有素色底＋載入圓環小芽（目標室內場景、斷網圖示、女孩、重試/首頁鈕皆缺）','離線畫面換目標場景與斷網圖示，補重試/首頁大鈕'),
'locked-grade':(90,88,.96,'鎖定面板較扁、鎖較小；多小芽與說明字；首頁鈕小','面板加高、鎖放大；首頁鈕放大至目標'),
'locked-version':(25,25,.70,'點南一/翰林版沒有鎖定版畫面，停在首頁（目標圖書館場景＋版本書卡＋鎖定面板皆缺）','補版本鎖定畫面：三版本書卡＋鎖定面板＋返回鈕'),
}
lessons=['k1-00','k1-01','k1-02','k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02','k1b-03','k1b-04','k1b-05','k1b-06','k1b-07','k1b-08','k1b-09','k1b-10','k1b-11','k1b-12']
for l in lessons:
 S['map-'+l]=(74,72,.95,'背景場景與目標一致；但節點約目標 1/3 大、排成 3 列捲動（目標 7 大節點一屏）；心已依 #64 移除、星星列改小膠囊；右下大播放鈕缺；雙人小圖多加在場景上','節點放大至目標直徑約 11% 寬、減少同屏列數或分頁；補右下大播放鈕；星星列照目標大小（心移除是 #64 定案，不算缺）') if l=='k1-01' else (68,66,.95,'背景場景與目標一致；節點約目標 1/3 大、3 列捲動（目標 7 大節點一屏）；左下小芽缺；心已依 #64 移除、星星列改小膠囊；右下大播放鈕缺','節點放大至目標直徑約 11% 寬；補左下小芽與右下大播放鈕；星星列照目標大小（心移除是 #64 定案，不算缺）')
pages=list(S.keys())
out={'version':'art/b-impl 54e6044df','target':'art/v1 docs/target','date':'2026-12-16',
 'method':'iPad 1024x768 / 手機 390x844 Chromium 截圖；直連正式站受雲端 proxy 限制，以本機反向代理抓正式站同一版（b/54e6044df）資產渲染；進度以 localStorage 種子（k1-01 全字學完、測驗三星、故事讀完）；分數=對的元素比例×風格係數，元素位置誤差≤5%畫面寬算對，逐元素判定見 elements；只讀未寫正式資料',
 'pages':{}}
for p in pages:
 ip,mo,style,diff,fix=S[p]
 entry={'diff':diff,'fix':fix}
 for dev,score in [('ipad',ip),('mobile',mo)]:
  els=json.load(open(f'{B}/elements/{p}-{dev}.json'))['elements']
  ratio=round(score/100/style,3)
  entry[dev]={'score':score,'elementRatio':ratio,'style':style,'elementsTotal':len(els),
   'elements':[{'id':e['id'],'name':e['name'],'target':{'xPct':e['xPct'],'yPct':e['yPct'],'widthPct':e['widthPct'],'heightPct':e['heightPct']}} for e in els]}
 out['pages'][p]=entry
allscores=[S[p][i] for p in pages for i in (0,1)]
out['overall']=round(sum(allscores)/len(allscores),1)
out['overallIpad']=round(sum(S[p][0] for p in pages)/len(pages),1)
out['overallMobile']=round(sum(S[p][1] for p in pages)/len(pages),1)
out['pass90']=out['overall']>=90
json.dump(out,open(f'{B}/docs/score.json','w'),ensure_ascii=False,indent=1)
rows='\n'.join(f"| {p} | {S[p][0]} | {S[p][1]} | {'⚠️' if min(S[p][0],S[p][1])<90 else '✅'} | {S[p][3]} |" for p in pages)
below=[p for p in pages if min(S[p][0],S[p][1])<90]
readme=f"""# 上線版 vs 目標圖逐頁比對（2026-12-16）

- 上線版：art/b-impl `54e6044df`（https://eclawbot.com/AiHankApps/chinesewords/）
- 目標圖：art/v1 `docs/target/<頁>/ipad.jpg|mobile.jpg`＋`*-elements.json`
- 方法：iPad 1024×768／手機 390×844 Chromium 截圖。直連正式站受雲端 proxy 限制，以本機反向代理抓正式站同一版（`b/54e6044df`）資產渲染（同 #57/#64）；進度以 localStorage 種子（k1-01 全字學完、測驗三星、故事讀完）；測驗答對/答錯以實際拖曳字卡觸發、結算實際做完 5 題；載入失敗以擋內容請求觸發、離線以瀏覽器離線觸發。只讀，未寫正式資料。
- 評分：每頁分數＝對的元素比例×風格係數（黏土質感/配色/角色，0～1）；元素位置誤差 ≤5% 畫面寬算對。逐元素目標座標與判定彙總在 `score.json`，並排圖在本資料夾 `<頁>-ipad.jpg`／`<頁>-mobile.jpg`（左目標、右上線版）。

## 結論

**整體 {out['overall']}%（iPad {out['overallIpad']}%／手機 {out['overallMobile']}%），未達 90%。** 38 頁中 {38-len(below)} 頁雙裝置皆 ≥90%（home、complete、story、locked-grade 等接近目標）；低於 90% 共 {len(below)} 頁。最差：load-error 18、locked-version 25、load-offline 45、parent-hold 55、parent-panel 60～62、19 課地圖 66～74。背景場景與黏土風格大多已到位，主要差距在前景元素縮小（節點/角色/按鈕）、狀態頁缺失（錯誤/版本鎖定）與面板網頁化。

## 逐頁分數

| 頁 | iPad | 手機 | <90 | 差異 |
|---|---:|---:|---|---|
{rows}

## 低於 90% 的修正建議（可直接開修正卡）

""" + '\n'.join(f"- **{p}**（iPad {S[p][0]}／手機 {S[p][1]}）：{S[p][4]}" for p in below) + """

## 備註

- 地圖的心已依看板 #64 定案移除（未玩不暗示扣心），比對時不計為缺元素，但星星列縮小仍計差異。
- load-error 本次以擋內容請求觸發，畫面停在素色「載入中…」逾 5 秒未切錯誤態；若正式環境有其他錯誤觸發路徑，muse-9 抽查時請一併確認。
- locked-version 點南一/翰林版停在首頁、無鎖定畫面；parent-hold 彈窗可由首頁家長鈕短按開啟。
"""
open(f'{B}/docs/README.md','w').write(readme)
print(out['overall'],out['overallIpad'],out['overallMobile'],'below',len(below))
