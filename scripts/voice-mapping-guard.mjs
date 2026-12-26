// 看板 #1057：語音「顯示文字／注音」與「實際音檔」對應守衛。
// 背景：「課，上課的課」manifest 文字與注音（ㄎㄜˋ）都正確，但音檔本身
// 念成「闊，上闊的闊」（ㄎㄨㄛˋ）——對應沒指錯、是錄音本身念錯，
// 結構檢查抓不到內容，只能登記已知錯音等老師重錄（known-wrong-recordings.json）。
// 本守衛擋的是同類的「對應型」錯誤再發生：
// 1. 同一份音檔內容（sha256 相同）被對到注音不同的文字（同音字如盛/聖/勝
//    注音相同不在此列；句尾標點不同、注音相同也不在此列）。
// 2. 生字條目「X，…的Y」頭尾字不同。
// 3. 已知錯音登記與 manifest 對不上（登記的 id/text/file 已不存在或被改），
//    避免重錄後忘了更新登記、或登記寫錯 id 靜默失效。
const normZhuyin = (z) => (z ?? '').replace(/[，。！？、；：「」『』（）\s]/g, '');

export function voiceMappingProblems(entries, { hashes = new Map(), knownWrong = [] } = {}) {
  const problems = [];
  const byHash = new Map();
  for (const e of entries) {
    if (e.kind === 'char') {
      const m = /^(.+)，.*的(.+)$/.exec(e.text ?? '');
      if (m && m[1] !== m[2]) problems.push(`生字頭尾不一致：${e.id} ${e.text}`);
    }
    const hash = hashes.get(e.file);
    if (hash) {
      const prev = byHash.get(hash);
      if (prev && normZhuyin(prev.zhuyin) !== normZhuyin(e.zhuyin)) {
        problems.push(`同音檔對到不同注音：${prev.id}「${prev.text}」與 ${e.id}「${e.text}」`);
      } else if (!prev) byHash.set(hash, e);
    }
  }
  const byId = new Map(entries.map((e) => [e.id, e]));
  for (const w of knownWrong) {
    const e = byId.get(w.id);
    if (!e) problems.push(`已知錯音登記找不到條目：${w.id}`);
    else if (e.text !== w.text || e.file !== w.file) {
      problems.push(`已知錯音登記與 manifest 不符：${w.id}`);
    }
  }
  return problems;
}

// 看板 #1060：選錯字的單字錄音，索引文字是「字（注音）」。
// 自己錄的（kind card）：括號裡的注音要跟標音一樣。
// 借別課字卡的（docs/voice/wrong-card-borrow.json）：那支錄音要真的在清單裡、是「X，…的X」，頭尾兩個字的標音都要是括號裡那個，
// 不然多音字會播到別的讀音（長大的長、長短的長）。
// 只寫「（注音）」的：同音字共用的單字錄音，注音一樣就能播。
const READING = /^（(˙?[ㄅ-ㄩ]{1,3}[ˊˇˋ]?)）$/;
const CARD = /^([\u4e00-\u9fff])（(˙?[ㄅ-ㄩ]{1,3}[ˊˇˋ]?)）$/;
export function wrongCardProblems(entries, cards) {
  const problems = [];
  for (const e of entries.filter((x) => x.kind === 'card')) {
    const zhuyin = READING.exec(e.text ?? '')?.[1] ?? CARD.exec(e.text ?? '')?.[2];
    if (!zhuyin || zhuyin !== e.zhuyin || e.lesson !== 'common') problems.push(`選錯單字標音不符：${e.id} ${e.text}`);
  }
  const byFile = new Map(entries.filter((e) => !e.alias).map((e) => [e.file, e]));
  for (const [text, file] of Object.entries(cards)) {
    const m = CARD.exec(text), e = byFile.get(`public/voice/${file}`);
    const z = (e?.zhuyin ?? '').split(/\s+/).map((v) => v.replace(/[，。]/g, ''));
    if (!m || !e || e.kind !== 'char' || e.text[0] !== m[1] || e.text.at(-1) !== m[1] || z[0] !== m[2] || z.at(-1) !== m[2]) {
      problems.push(`借用字卡讀音不符：${text} ${file}`);
    }
  }
  return problems;
}
