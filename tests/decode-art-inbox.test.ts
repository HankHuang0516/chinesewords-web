import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const script = path.resolve(__dirname, '../scripts/decode-art-inbox.mjs');
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([20, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(12)]);

function repo(maxBytes = 1000) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'art-inbox-'));
  fs.mkdirSync(path.join(dir, 'docs/art'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs/art/manifest.json'), JSON.stringify({ entries: [
    { id: 'k1b-01/a', path: 'public/art/k1b-01/a.webp', maxBytes },
    { id: 'k1b-01/b', path: 'public/art/k1b-01/b.webp', maxBytes },
  ] }));
  return dir;
}
function run(dir) {
  try { return { code: 0, out: execFileSync('node', [script, dir], { encoding: 'utf8' }) }; }
  catch (e: any) { return { code: e.status, out: String(e.stdout) }; }
}

describe('decode-art-inbox', () => {
  it('decodes base64 text stored at the manifest path in place', () => {
    const dir = repo();
    fs.mkdirSync(path.join(dir, 'public/art/k1b-01'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'public/art/k1b-01/a.webp'), webp.toString('base64'));
    expect(run(dir).code).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'public/art/k1b-01/a.webp'))).toEqual(webp);
  });
  it('moves art-inbox .b64 files to the manifest path and removes them', () => {
    const dir = repo();
    fs.mkdirSync(path.join(dir, 'art-inbox/k1b-01'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'art-inbox/k1b-01/b.webp.b64'), 'data:image/webp;base64,' + webp.toString('base64'));
    expect(run(dir).code).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'public/art/k1b-01/b.webp'))).toEqual(webp);
    expect(fs.existsSync(path.join(dir, 'art-inbox/k1b-01/b.webp.b64'))).toBe(false);
  });
  it('leaves real WebP files alone', () => {
    const dir = repo();
    fs.mkdirSync(path.join(dir, 'public/art/k1b-01'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'public/art/k1b-01/a.webp'), webp);
    const r = run(dir);
    expect(r.code).toBe(0);
    expect(r.out).toContain('共 0 張');
  });
  it('rejects an image over the size limit, an unknown id, and a non-WebP payload', () => {
    const dir = repo(10);
    fs.mkdirSync(path.join(dir, 'art-inbox/k1b-01'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'art-inbox/k1b-01/a.webp.b64'), webp.toString('base64'));
    fs.writeFileSync(path.join(dir, 'art-inbox/k1b-01/zzz.webp.b64'), webp.toString('base64'));
    fs.writeFileSync(path.join(dir, 'art-inbox/k1b-01/b.webp.b64'), Buffer.from('not an image at all').toString('base64'));
    const r = run(dir);
    expect(r.code).toBe(1);
    expect(r.out).toContain('超過上限');
    expect(r.out).toContain('manifest 沒有');
    expect(r.out).toContain('不是 WebP');
    expect(fs.existsSync(path.join(dir, 'public/art/k1b-01/a.webp'))).toBe(false);
  });
});
