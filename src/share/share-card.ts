import qrcode from 'qrcode-generator';

// 看板 #385 成果分享圖：只含課名、星數與 QR（src 參數），
// 不含兒童姓名、照片或任何個人資料。圖在本機 canvas 產生，不上傳。
export function shareUrl(lessonId: string): string {
  return `https://eclawbot.com/AiHankApps/chinesewords/?src=share-${encodeURIComponent(lessonId)}#/lesson/${encodeURIComponent(lessonId)}`;
}

export function qrModules(text: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  return Array.from({ length: count }, (_, r) =>
    Array.from({ length: count }, (_, c) => qr.isDark(r, c)));
}

export interface ShareCardInput { lessonId: string; title: string; stars: number }

export function drawShareCard(canvas: HTMLCanvasElement, input: ShareCardInput): string {
  const W = 1080; const H = 1080;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  ctx.fillStyle = '#fff7e0'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ff8a3d'; ctx.fillRect(0, 0, W, 180);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, "Noto Sans TC", sans-serif';
  ctx.fillText('國小認字寫字', W / 2, 115);
  ctx.fillStyle = '#333333';
  ctx.font = 'bold 72px system-ui, "Noto Sans TC", sans-serif';
  ctx.fillText('這一課完成了！', W / 2, 320);
  ctx.font = '56px system-ui, "Noto Sans TC", sans-serif';
  ctx.fillText(`「${input.title}」`, W / 2, 430);
  ctx.fillStyle = '#e07b1f';
  ctx.font = 'bold 64px system-ui, "Noto Sans TC", sans-serif';
  ctx.fillText(`星星 ${Math.max(0, Math.floor(input.stars))} 顆`, W / 2, 540);
  const modules = qrModules(shareUrl(input.lessonId));
  const qrSize = 360; const cell = qrSize / modules.length;
  const x0 = (W - qrSize) / 2; const y0 = 610;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 - 24, y0 - 24, qrSize + 48, qrSize + 48);
  ctx.fillStyle = '#222222';
  modules.forEach((row, r) => row.forEach((dark, c) => {
    if (dark) ctx.fillRect(x0 + c * cell, y0 + r * cell, Math.ceil(cell), Math.ceil(cell));
  }));
  ctx.fillStyle = '#666666';
  ctx.font = '36px system-ui, "Noto Sans TC", sans-serif';
  ctx.fillText('掃 QR 一起玩這一課', W / 2, 1030);
  return canvas.toDataURL('image/png');
}

export function downloadShareCard(input: ShareCardInput): string {
  const canvas = document.createElement('canvas');
  const dataUrl = drawShareCard(canvas, input);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `share-${input.lessonId}.png`;
  a.click();
  return dataUrl;
}
