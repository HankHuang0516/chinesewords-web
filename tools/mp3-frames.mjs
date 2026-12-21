// 看板 #639：逐段語音全數檢查的 MP3 frame 解析。
// CI 的 check_voice --ci-baseline 以前不探測音檔（probe=false），
// .mp3.b64 也只驗檔頭；壞掉或截斷的音檔會一路綠燈到正式站。
// 這支把每個 frame 走完：sync、版本、Layer III、bitrate、
// sample rate、frame 長度、總時長，任一不一致回 null（必失敗）。
const BITRATES = {
  3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
  0: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES = {
  3: [44100, 48000, 32000],
  2: [22050, 24000, 16000],
  0: [11025, 12000, 8000],
};

/** 解析完整 MP3 buffer；成功回 {frames,duration,sampleRate,channels}，失敗回 null。 */
export function parseMp3Frames(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;
  let i = 0;
  if (buf.subarray(0, 3).toString('latin1') === 'ID3') {
    if (buf.length < 10) return null;
    i = 10 + ((buf[6] & 0x7f) << 21 | (buf[7] & 0x7f) << 14 | (buf[8] & 0x7f) << 7 | (buf[9] & 0x7f));
  }
  let frames = 0;
  let samples = 0;
  let sampleRate = 0;
  let channels = 0;
  while (i < buf.length) {
    // ID3v1 尾標固定 128 bytes，合法尾巴。
    if (buf.length - i === 128 && buf.subarray(i, i + 3).toString('latin1') === 'TAG') break;
    if (i + 4 > buf.length) return null;
    const h = buf.readUInt32BE(i);
    if ((h >>> 21) !== 0x7ff) return null;
    const version = (h >>> 19) & 3;
    const layer = (h >>> 17) & 3;
    const bitrateIndex = (h >>> 12) & 15;
    const rateIndex = (h >>> 10) & 3;
    const padding = (h >>> 9) & 1;
    const channelMode = (h >>> 6) & 3;
    if (version === 1 || layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) return null;
    const bitrate = BITRATES[version][bitrateIndex] * 1000;
    const rate = SAMPLE_RATES[version][rateIndex];
    const frameLength = Math.floor((version === 3 ? 144 : 72) * bitrate / rate) + padding;
    if (frameLength < 4 || i + frameLength > buf.length) return null;
    if (sampleRate && rate !== sampleRate) return null;
    sampleRate = rate;
    channels = channelMode === 3 ? 1 : 2;
    frames += 1;
    samples += version === 3 ? 1152 : 576;
    i += frameLength;
  }
  if (!frames || !sampleRate) return null;
  return { frames, duration: samples / sampleRate, sampleRate, channels };
}
