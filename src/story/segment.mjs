/**
 * 把一句故事切成詞，換行時不把一個詞拆成兩行。
 * 詞表在 story-words.json；一樣長時先取前面的詞（「左手上」＝左手／上，不是左／手上）。
 * 只回傳每一段的字數；查不到的字自己一段。
 */
export function wordLengths(chars, words) {
  const n = chars.length;
  const best = new Array(n + 1).fill(-1);
  const from = new Array(n + 1).fill(0);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    let word = '';
    for (let j = i; j < Math.min(n, i + 4); j++) {
      word += chars[j];
      const size = j - i + 1;
      if (size > 1 && !words.has(word)) continue;
      const score = best[i] + (size > 1 ? size * size * 10 : 1);
      if (score >= best[j + 1]) { best[j + 1] = score; from[j + 1] = i; }
    }
  }
  const lengths = [];
  for (let end = n; end > 0; end = from[end]) lengths.unshift(end - from[end]);
  return lengths;
}
