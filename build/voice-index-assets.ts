import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

type VoiceIndex = { version: string; files: Record<string, string>; warm: string[] };

function shippedRecording(root: string, file: string): boolean {
  if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/[a-z0-9_-]+\.mp3(?:\.b64)?$/i.test(file)) return false;
  const info = statSync(join(root, file), { throwIfNoEntry: false });
  return !!info?.isFile() && info.size > 0;
}

function filteredIndex(root: string, path: string): string {
  const original = readFileSync(path, 'utf8');
  const index = JSON.parse(original) as VoiceIndex;
  const available = new Map<string, boolean>();
  const keep = (file: string) => {
    if (!available.has(file)) available.set(file, shippedRecording(root, file));
    return available.get(file);
  };
  const entries = Object.entries(index.files);
  const files = entries.filter(([, file]) => keep(file));
  const warm = index.warm.filter(keep);
  return files.length === entries.length && warm.length === index.warm.length
    ? original
    : JSON.stringify({ ...index, files: Object.fromEntries(files), warm }) + '\n';
}

/** Work on the copied publish tree, never rewrite the planned/source indexes. */
export function prunePublishedVoiceIndexes(root: string): void {
  if (!existsSync(root)) return;
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const path = join(root, dir.name, 'index.json');
    if (existsSync(path)) writeFileSync(path, filteredIndex(root, path));
  }
}

export function voiceIndexAssets(): Plugin {
  let outputVoice = '';
  return {
    name: 'voice-index-assets',
    configResolved(config) {
      outputVoice = resolve(config.root, config.build.outDir, 'voice');
    },
    configureServer(server) {
      if (!server.config.publicDir) return;
      const root = join(server.config.publicDir, 'voice');
      const prefix = `${server.config.base}voice/`;
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if ((req.method !== 'GET' && req.method !== 'HEAD') || !url?.startsWith(prefix)) return next();
        const match = /^([a-z0-9_-]+)\/index\.json$/i.exec(url.slice(prefix.length));
        if (!match) return next();
        const path = join(root, match[1], 'index.json');
        if (!existsSync(path)) return next();
        try {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(req.method === 'HEAD' ? undefined : filteredIndex(root, path));
        } catch (error) { next(error); }
      });
    },
    writeBundle() {
      prunePublishedVoiceIndexes(outputVoice);
    },
  };
}
