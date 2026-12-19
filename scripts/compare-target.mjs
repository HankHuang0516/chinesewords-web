import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, basename, extname } from 'node:path';
import { chromium } from '@playwright/test';

const [target, actual, outDir] = process.argv.slice(2);
if (!target || !actual || !outDir) {
  console.error('用法：node scripts/compare-target.mjs 目標.jpg 實作.png 輸出資料夾');
  process.exit(2);
}

async function imageData(file) {
  const mime = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp' }[extname(file).toLowerCase()];
  if (!mime) throw new Error('只接受 JPG、PNG 或 WebP');
  return `data:image/${mime};base64,${(await readFile(file)).toString('base64')}`;
}

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {},
);
try {
  const page = await browser.newPage();
  const [srcA, srcB] = await Promise.all([imageData(target), imageData(actual)]);
  const result = await page.evaluate(async ([srcA, srcB]) => {
    async function load(src) {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    }
    const [a, b] = await Promise.all([load(srcA), load(srcB)]);
    if (a.width !== b.width || a.height !== b.height)
      throw new Error(`圖片尺寸不同：${a.width}×${a.height} 與 ${b.width}×${b.height}，不能拉伸後比較`);
    function draw(w, h) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      return [canvas, ctx];
    }
    const [pair, pairCtx] = draw(a.width * 2, a.height);
    pairCtx.drawImage(a, 0, 0);
    pairCtx.drawImage(b, a.width, 0);
    const width = 512;
    const height = Math.round(a.height * width / a.width);
    function pixels(img) {
      const [, ctx] = draw(width, height);
      ctx.drawImage(img, 0, 0, width, height);
      return ctx.getImageData(0, 0, width, height).data;
    }
    const p = pixels(a);
    const q = pixels(b);
    const [heat, heatCtx] = draw(width, height);
    const sample = heatCtx.createImageData(width, height);
    const c1 = (0.01 * 255) ** 2;
    const c2 = (0.03 * 255) ** 2;
    let score = 0;
    let weight = 0;
    for (let y = 0; y < height; y += 8) {
      for (let x = 0; x < width; x += 8) {
        let n = 0, s = 0, t = 0, ss = 0, tt = 0, st = 0;
        for (let j = y; j < Math.min(height, y + 8); j++) {
          for (let i = x; i < Math.min(width, x + 8); i++) {
            const k = 4 * (width * j + i);
            const l = 0.2126 * p[k] + 0.7152 * p[k + 1] + 0.0722 * p[k + 2];
            const m = 0.2126 * q[k] + 0.7152 * q[k + 1] + 0.0722 * q[k + 2];
            const d = (Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2])) / 765;
            const intensity = Math.min(d * 3, 1);
            sample.data[k] = Math.round(Math.min(intensity * 2, 1) * 255);
            sample.data[k + 1] = Math.round(Math.max(2 * intensity - 1, 0) * 220);
            sample.data[k + 3] = 255;
            n++; s += l; t += m; ss += l * l; tt += m * m; st += l * m;
          }
        }
        const u = s / n, v = t / n;
        const vu = Math.max(0, ss / n - u * u), vv = Math.max(0, tt / n - v * v);
        const cov = st / n - u * v;
        score += n * ((2 * u * v + c1) * (2 * cov + c2)) / ((u * u + v * v + c1) * (vu + vv + c2));
        weight += n;
      }
    }
    heatCtx.putImageData(sample, 0, 0);
    return { original: { width: a.width, height: a.height }, analysis: { width, height }, ssim: score / weight, pair: pair.toDataURL(), heat: heat.toDataURL() };
  }, [srcA, srcB]);
  const { pair, heat, ...measurements } = result;
  function png(url) { return Buffer.from(url.split(',')[1], 'base64'); }
  const report = { target: basename(target), actual: basename(actual), ...measurements, method: 'luminance SSIM, 8×8 non-overlapping windows, pixel-weighted; separate from element acceptance' };
  await mkdir(outDir, { recursive: true });
  await Promise.all([
    writeFile(join(outDir, 'comparison.png'), png(pair)),
    writeFile(join(outDir, 'difference.png'), png(heat)),
    writeFile(join(outDir, 'score.json'), JSON.stringify(report, null, 2) + '\n'),
  ]);
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
