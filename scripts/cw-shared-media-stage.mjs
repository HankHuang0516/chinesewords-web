import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const BASE = '/AiHankApps/chinesewords/';
const MAP = 'media-map.json';
const INVENTORY = 'media-map-inventory.json';
const MAX_SHELL_BYTES = 256 * 1024;
const SCOPE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const LESSON = /^(?:k1b?-\d\d|(?:kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)$/;
const MARKER = '.cw-local-only';
const COMPILED_MARKER = 'cw-shared-media-enabled.txt';
const buildBase = build => BASE + 'b/' + build + '/';
async function checkCompiledMarker(folder, build, production = false) {
    let marker;
    try { marker = JSON.parse(await file(path.join(folder, COMPILED_MARKER))); }
    catch { throw Error('Invalid compiled marker'); }
    requireValue(record(marker) && marker.app === 'chinesewords' && marker.base === buildBase(build) &&
        (production
            ? Object.keys(marker).length === 6 && marker.version === 2 && marker.build === build &&
                marker.mode === 'shared' && marker.audience === 'production'
            : Object.keys(marker).length === 3 && marker.version === 1), 'Compiled marker does not match selected build and mode');
}
function checkLauncher(html, build, actual) {
    const base = buildBase(build);
    const contained = new Set(actual);
    for (const tag of html.matchAll(/<(script|link)\b([^>]+)>/gi)) {
        const attrs = new Map([...tag[2].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
            .map(([, key, a, b, c]) => [key.toLowerCase(), a ?? b ?? c]));
        const script = tag[1].toLowerCase() === 'script';
        if (!script && !/\b(?:stylesheet|modulepreload)\b/i.test(attrs.get('rel') || '')) continue;
        const url = attrs.get(script ? 'src' : 'href');
        if (!url) continue;
        const parsed = new URL(url, 'http://localhost' + base);
        if (!parsed.pathname.startsWith(BASE)) {
            requireValue(/^(?:https?:)?\/\//i.test(url), 'Launcher reference outside selected build');
            continue;
        }
        const key = parsed.pathname.slice(base.length);
        requireValue(url.startsWith(base) && relative(key) && contained.has(key), 'Launcher reference outside or missing in selected build');
    }
}
const MARKER_TEXT = 'Elementary disposable local staging only\n';
const ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const SEGMENT = /^[A-Za-z0-9_.-]+$/;
const MEDIA_KEY = /^(art|voice)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/;
const HASH = /^[a-f0-9]{64}$/;
const hash = value => createHash('sha256').update(value).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const requireValue = (ok, message) => { if (!ok) throw Error(message); };
const ext = name => (/^art\/.+\.webp$/.test(name) ? '.webp' :
    /^voice\/.+\.mp3(?:\.b64)?$/.test(name) ? name.endsWith('.b64') ? '.mp3.b64' : '.mp3' : null);
const relative = name => typeof name === 'string' && name.split('/').every(s => SEGMENT.test(s) && s !== '.' && s !== '..');
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const exists = async p => fs.lstat(p).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });

async function directory(p, create = false) {
    if (create) await fs.mkdir(p).catch(e => { if (e.code !== 'EEXIST') throw e; });
    requireValue((await fs.lstat(p)).isDirectory() && await fs.realpath(p) === p, 'Invalid or symlink directory: ' + p);
    return p;
}

async function file(p) {
    requireValue((await fs.lstat(p)).isFile() && await fs.realpath(p) === p, 'Not a regular file: ' + p);
    return fs.readFile(p);
}
async function walk(dir, entry = '') {
    const out = [], seen = new Set();
    for (const name of (await fs.readdir(path.join(dir, entry))).sort()) {
        const key = entry + name, folded = name.toLowerCase();
        requireValue(!seen.has(folded), 'Build contains case-colliding paths: ' + key);
        seen.add(folded);
        requireValue(relative(key), 'Unsupported build path: ' + key);
        const p = path.join(dir, key), st = await fs.lstat(p);
        if (st.isDirectory()) out.push(...await walk(dir, key + '/'));
        else {
            requireValue(st.isFile(), 'Not a regular file: ' + key);
            out.push(key);
        }
    }
    return out;
}

async function localRoot(input, initializing = false) {
    requireValue(typeof input === 'string' && input.length > 0, 'Missing local staging root');
    requireValue((await fs.lstat(path.resolve(input))).isDirectory(), 'Invalid staging root');
    const root = await fs.realpath(input);
    const temporary = await Promise.all([...new Set([tmpdir(), '/tmp'])].map(p => fs.realpath(p)));
    requireValue(temporary.some(p => root.startsWith(p + path.sep)), 'Staging root must be a private temporary subdirectory');
    if (!initializing) requireValue((await file(path.join(root, MARKER))).toString() === MARKER_TEXT, 'Not initialized as local staging');
    return root;
}
export async function init({ root: input }) {
    const root = await localRoot(input, true);
    requireValue((await fs.readdir(root)).length === 0, 'Use an empty temporary staging directory');
    await fs.writeFile(path.join(root, MARKER), MARKER_TEXT, { flag: 'wx' });
    return { initialized: true };
}
async function atomicFile(target, data) {
    const temporary = target + '.' + randomUUID();
    try {
        await fs.writeFile(temporary, data, { flag: 'wx' });
        await fs.rename(temporary, target);
    } finally { await fs.rm(temporary, { force: true }); }
}
function buildId(id) { requireValue(typeof id === 'string' && ID.test(id), 'Invalid build id'); }
function objectName(key, url) {
    requireValue(MEDIA_KEY.test(key) && !!ext(key) && typeof url === 'string' &&
        url.startsWith(BASE + 'media/'), 'Invalid manifest entry');
    const name = url.slice((BASE + 'media/').length), suffix = ext(key);
    requireValue(name.endsWith(suffix) && HASH.test(name.slice(0, -suffix.length)), 'Invalid SHA-256 or suffix');
    return name;
}

function scopeOf(key) {
    const [kind, folder, ...rest] = key.split('/');
    if (!rest.length || !SCOPE.test(folder)) return;
    if (kind === 'art' && LESSON.test(folder) && rest.join('/') !== 'cover.webp') return folder;
    // 跟 src/media/shared-media.ts 的 wordScope 一樣：拼詞圖照 hash 第二個字分小包
    if (kind === 'art' && folder === 'word') return rest.length === 1 && /^[a-z0-9]{2,}\.webp$/.test(rest[0]) ? 'word-' + rest[0][1] : undefined;
    if (kind === 'voice' && folder !== 'companions' && folder !== 'dictation') return folder;
}
function shardPath(scope) { return 'media-map/' + scope + '.json'; }
function partition(entries) {
    const shell = Object.create(null), scopes = Object.create(null);
    for (const [key, url] of Object.entries(entries)) {
        const scope = scopeOf(key);
        (scope ? (scopes[scope] ??= Object.create(null)) : shell)[key] = url;
    }
    return { shell, scopes };
}
function checkMap(value, version, count) {
    requireValue(record(value) && Object.keys(value).length === count && value.version === version &&
        record(value.entries) && Object.keys(value.entries).length > 0, 'Malformed or empty media map');
}
async function readEntries(dir, actual, production) {
    const raw = await file(path.join(dir, MAP));
    requireValue(!production || raw.length <= MAX_SHELL_BYTES, 'Production media shell exceeds 256 KiB before compression');
    const manifest = JSON.parse(raw);
    checkMap(manifest, production ? 2 : 1, production ? 3 : 2);
    if (!production) return manifest.entries;
    const { shards } = manifest;
    requireValue(Array.isArray(shards) && shards.length && shards.every(s => typeof s === 'string' && SCOPE.test(s)) &&
        new Set(shards).size === shards.length, 'Malformed media shard inventory');
    const paths = new Set(shards.map(shardPath));
    const inventory = JSON.parse(await file(path.join(dir, INVENTORY)));
    const expected = [MAP, ...paths];
    requireValue(record(inventory) && inventory.version === 2 && record(inventory.files) &&
        Object.keys(inventory.files).length === expected.length &&
        expected.every(key => HASH.test(inventory.files[key] || '')), 'Invalid exported media map inventory');
    for (const key of expected) {
        requireValue(hash(await file(path.join(dir, key))) === inventory.files[key], 'Tampered exported media map: ' + key);
    }
    requireValue(actual.filter(key => key.startsWith('media-map/')).length === paths.size &&
        [...paths].every(key => actual.includes(key)), 'Missing or unexpected media shard file');
    const all = Object.create(null), folded = new Set();
    function add(group, scope) {
        for (const [key, value] of Object.entries(group)) {
            requireValue(scopeOf(key) === scope && !folded.has(key.toLowerCase()), 'Wrong media shard or duplicate path: ' + key);
            folded.add(key.toLowerCase());
            all[key] = value;
        }
    }
    add(manifest.entries, undefined);
    for (const scope of shards) {
        const shard = JSON.parse(await file(path.join(dir, shardPath(scope))));
        checkMap(shard, 1, 2);
        add(shard.entries, scope);
    }
    return all;
}

async function check(dir, media, seal, build) {
    requireValue(record(seal) && seal.version === 1 && typeof seal.shared === 'boolean' && record(seal.files), 'Malformed build seal');
    const keys = Object.keys(seal.files);
    requireValue(keys.includes('index.html') && keys.every(k => relative(k) && HASH.test(seal.files[k])), 'Malformed build closure');
    const actual = await walk(dir);
    requireValue(actual.length === keys.length && actual.every(key => Object.hasOwn(seal.files, key)), 'Build files missing or unexpected');
    for (const key of actual) requireValue(hash(await file(path.join(dir, key))) === seal.files[key], 'Tampered build file: ' + key);
    if (!seal.shared) {
        requireValue(!actual.includes(MAP), 'Legacy build contains a media map');
        return;
    }
    await checkShared(dir, media, build, actual, seal.production === true, seal.mediaKeys);
}

async function checkShared(dir, media, build, actual, production, sealedMediaKeys) {
    await checkCompiledMarker(dir, build, production);
    checkLauncher((await file(path.join(dir, 'index.html'))).toString('utf8'), build, actual);
    const entries = await readEntries(dir, actual, production);
    requireValue(!actual.some(ext), 'Unexpected staged media layout');
    if (sealedMediaKeys !== undefined) {
        requireValue(Array.isArray(sealedMediaKeys) && sealedMediaKeys.length === Object.keys(entries).length &&
            new Set(sealedMediaKeys).size === sealedMediaKeys.length &&
            sealedMediaKeys.every(k => Object.hasOwn(entries, k)), 'Missing or extra media map entry');
    }
    const objects = new Set(Object.entries(entries).map(([key, url]) => objectName(key, url)));
    for (const name of objects) {
        const bytes = await file(path.join(media, name));
        requireValue(bytes.length > 0 && hash(bytes) === name.slice(0, 64), 'Tampered media object: ' + name);
    }
    const prefix = BASE + 'b/' + build + '/';
    for (const key of actual.filter(key => key.endsWith('.css') || key.endsWith('.html'))) {
        transformUrls(key, await file(path.join(dir, key)), url => {
            if (url.startsWith(BASE + 'media/')) {
                requireValue(objects.has(url.slice((BASE + 'media/').length)), 'Unmapped shared URL in ' + key);
            } else if (production) {
                requireValue(!strayEligibleUrl(url), 'Unrewritten eligible URL in ' + key);
            }
            requireValue(!versionedMediaKey(url, prefix), 'Unrewritten eligible URL in ' + key);
            return url;
        });
    }
    const scopeKey = 'cw-shared-media-voice-scopes.json';
    const indexKey = scope => 'voice/' + scope + '/index.json';
    requireValue(actual.includes(scopeKey), 'Missing compiled voice scope inventory');
    const scopes = JSON.parse(await file(path.join(dir, scopeKey)));
    requireValue(Array.isArray(scopes) && scopes.includes('common')
        && scopes.every(scope => typeof scope === 'string' && /^[a-z0-9_-]+$/.test(scope))
        && new Set(scopes).size === scopes.length, 'Malformed compiled voice scopes');
    requireValue(actual.includes('content/index.json'), 'Missing versioned curriculum index');
    const catalog = JSON.parse(await file(path.join(dir, 'content/index.json')));
    requireValue(record(catalog) && Array.isArray(catalog.grades)
        && catalog.grades.every(grade => record(grade) && Array.isArray(grade.terms)
            && grade.terms.every(term => record(term) && Array.isArray(term.lessons))),
        'Malformed versioned curriculum index');
    const ready = catalog.grades.flatMap(g => g.terms.flatMap(t => t.lessons))
        .filter(lesson => lesson?.ready === true).map(lesson => lesson.id);
    const declared = new Set(scopes);
    requireValue(ready.every(id => declared.has(id)), 'Missing voice scope for ready curriculum');
    const expected = new Set(scopes.map(indexKey));
    for (const key of actual.filter(key => /^voice\/[a-z0-9_-]+\/index\.json$/.test(key))) {
        requireValue(expected.has(key), 'Unexpected shipped voice index: ' + key);
    }
    for (const scope of scopes) {
        const key = indexKey(scope);
        requireValue(actual.includes(key), 'Missing required voice index: ' + key);
        const index = JSON.parse(await file(path.join(dir, key)));
        requireValue(record(index) && typeof index.version === 'string' && index.version.trim()
            && record(index.files) && Array.isArray(index.warm)
            && (scope !== 'common' || (Object.keys(index.files).length > 0 && index.warm.length > 0)),
            'Malformed elementary voice index: ' + key);
        for (const name of [...Object.values(index.files), ...index.warm]) {
            const logical = 'voice/' + name;
            requireValue(typeof name === 'string' && relative(name) && ext(logical)
                && MEDIA_KEY.test(logical) && Object.hasOwn(entries, logical),
                'Invalid or unmapped voice entry in ' + key);
        }
    }

}

async function layout(root, create) {
    const builds = await directory(path.join(root, 'b'), create);
    const seals = await directory(path.join(root, '.cw-seals'), create);
    return { builds, seals, media: path.join(root, 'media') };
}
async function lock(root, action) {
    const guard = path.join(root, '.cw-lock');
    await fs.mkdir(guard);
    try { return await action(); }
    finally { await fs.rmdir(guard); }
}

function versionedMediaKey(url, prefix) {
    if (!url.startsWith(prefix)) return null;
    const remainder = url.slice(prefix.length), key = remainder.split(/[?#]/, 1)[0];
    if (!ext(key)) return null;
    requireValue(MEDIA_KEY.test(key) && remainder === key, 'Unsafe versioned media URL');
    return key;
}

function strayEligibleUrl(url) {
    // All static app-managed eligible media must be in this selected build before
    // rewriting, or in the selected app's CAS pool after rewriting.
    return /(?:^|\/)(?:art\/.+\.webp|voice\/.+\.mp3(?:\.b64)?)(?:[?#]|$)/.test(url);
}

function rewritten(key, data, entries, build, production) {
    const prefix = BASE + 'b/' + build + '/';
    return transformUrls(key, data, url => {
        const logical = versionedMediaKey(url, prefix);
        if (logical === null) {
            if (production) requireValue(!strayEligibleUrl(url), 'Eligible URL outside selected build in ' + key);
            return url;
        }
        requireValue(Object.hasOwn(entries, logical), 'Unmapped eligible URL in ' + key);
        return entries[logical];
    });
}

function transformUrls(key, data, resolve) {
    if (key.endsWith('.css')) return data.toString('utf8').replace(/(url\(\s*)(["']?)([^\s"'()]+)\2(\s*\))/gi,
        (_, pre, quote, url, post) => pre + quote + resolve(url) + quote + post);
    if (key.endsWith('.html')) return data.toString('utf8').replace(/(\s(?:src|href)\s*=\s*)(["'])([^"'<>]+)\2/gi,
        (_, pre, quote, url) => pre + quote + resolve(url) + quote);
    return data;
}

export async function pack({ root: input, dist, build, shared = false, production = false }) {
    buildId(build);
    requireValue(!production || shared, 'Production requires --shared-media');
    const root = await localRoot(input);
    requireValue(typeof dist === 'string' && dist.length > 0 && (await fs.lstat(path.resolve(dist))).isDirectory(), 'Invalid dist directory');
    const source = await fs.realpath(dist);
    requireValue(source !== root && !source.startsWith(root + '/') && !root.startsWith(source + '/'), 'Dist and stage must be separate');
    return lock(root, async () => {
        const { builds, seals, media } = await layout(root, true);
        const final = path.join(builds, build), sealFile = path.join(seals, build + '.json');
        requireValue(!await exists(final) && !await exists(sealFile), 'Build already exists');
        const keys = await walk(source);
        requireValue(keys.includes('index.html') && !keys.includes(MAP) && !keys.includes(INVENTORY) && !keys.some(k => k.startsWith('media-map/')), 'Missing build entry or reserved media map');
        requireValue(keys.includes(COMPILED_MARKER) === shared, 'Compiled shared-media mode does not match staging mode');
        if (shared) await checkCompiledMarker(source, build, production);
        const entries = Object.create(null), files = Object.create(null);
        const temp = await fs.mkdtemp(path.join(root, '.cw-stage-'));
        const added = new Set(), objects = new Set();
        try {
            if (shared) {
                await directory(media, true);
                for (const key of keys.filter(ext)) {
                    requireValue(MEDIA_KEY.test(key), 'Invalid shared media path: ' + key);
                    const bytes = await file(path.join(source, key));
                    requireValue(bytes.length > 0, 'Empty shared media: ' + key);
                    const sha = hash(bytes), name = sha + ext(key), object = path.join(media, name);
                    if (await exists(object)) requireValue(hash(await file(object)) === sha, 'Tampered media object: ' + name);
                    else {
                        const candidate = path.join(temp, '.cw-object-' + randomUUID());
                        await fs.writeFile(candidate, bytes, { flag: 'wx' });
                        await fs.link(candidate, object); // never replace an existing content-addressed object
                        await fs.unlink(candidate);
                        added.add(name);
                    }
                    entries[key] = BASE + 'media/' + name;
                    objects.add(name);
                }
                requireValue(objects.size > 0, 'No eligible shared media');
                async function writeMap(key, spec) {
                    const body = JSON.stringify(spec) + '\n';
                    await fs.writeFile(path.join(temp, key), body, { flag: 'wx' });
                    files[key] = hash(body);
                }
                if (production) {
                    const { shell, scopes } = partition(entries);
                    const shards = Object.keys(scopes).sort();
                    await fs.mkdir(path.join(temp, 'media-map'));
                    await writeMap(MAP, { version: 2, entries: shell, shards });
                    for (const scope of shards) await writeMap(shardPath(scope), { version: 1, entries: scopes[scope] });
                    await writeMap(INVENTORY, { version: 2, files: { ...files } });
                } else await writeMap(MAP, { version: 1, entries });
            }
            for (const key of keys) {
                if (Object.hasOwn(entries, key)) continue;
                const raw = await file(path.join(source, key)), data = shared ? rewritten(key, raw, entries, build, production) : raw;
                const out = path.join(temp, key);
                await fs.mkdir(path.dirname(out), { recursive: true });
                await fs.writeFile(out, data, { flag: 'wx' });
                files[key] = hash(data);
            }
            const seal = { version: 1, shared, ...(production ? { production } : {}), files, mediaKeys: Object.keys(entries) };
            await check(temp, media, seal, build);
            await fs.rename(temp, final);
            await atomicFile(sealFile, json(seal));
            return { build, shared, ...(production ? { production } : {}), referenced: objects.size, added: added.size };
        } finally { await fs.rm(temp, { force: true, recursive: true }); }
    });
}

async function verifyAt(root, build, production) {
    const { builds, seals, media } = await layout(root, false);
    const seal = JSON.parse(await file(path.join(seals, build + '.json')));
    requireValue((seal.production === true) === production, 'Selected build and verification mode do not match');
    const folder = await directory(path.join(builds, build));
    if (seal.shared) await directory(media);
    await check(folder, media, seal, build);
    return { build, shared: seal.shared, ...(production ? { production } : {}) };
}

export async function verify({ root: input, build, production = false }) {
    buildId(build);
    return verifyAt(await localRoot(input), build, production);
}
export async function verifyExport({ root: input, build, production = false }) {
    buildId(build);
    requireValue(production, 'Export verification requires --production');
    const root = await localRoot(input, true);
    const folder = await directory(path.join(root, 'b', build));
    const media = await directory(path.join(root, 'media'));
    await checkShared(folder, media, build, await walk(folder), true);
    return { build, shared: true, production: true };
}

export async function activate({ root: input, build, production = false }) {
    buildId(build);
    const root = await localRoot(input);
    return lock(root, async () => {
        const result = await verifyAt(root, build, production);
        const pointer = path.join(root, '.cw-active.json');
        let previous = null;
        if (await exists(pointer)) {
            const value = JSON.parse(await file(pointer));
            requireValue(record(value) && value.version === 1, 'Invalid active pointer');
            buildId(value.current);
            previous = value.current;
        }
        const folder = path.join(root, 'b', build);
        const launch = await file(path.join(folder, 'index.html'));
        const built = await exists(path.join(folder, 'BUILD.txt')) ? await file(path.join(folder, 'BUILD.txt')) : null;
        const rootIndex = path.join(root, 'index.html'), rootBuild = path.join(root, 'BUILD.txt');
        for (const target of [rootIndex, rootBuild]) {
            const found = await exists(target);
            requireValue(!found || found.isFile(), 'Invalid root entry: ' + target);
        }
        if (built !== null) await atomicFile(rootBuild, built);
        else if (await exists(rootBuild)) await fs.unlink(rootBuild);
        // Each file switches atomically, with the relevant app-launch pointer (HTML) last.
        // This is not a multi-file transaction; both old/new version directories remain complete.
        await atomicFile(rootIndex, launch);
        if (previous !== build) await atomicFile(pointer, json({ version: 1, current: build, previous }));
        return { ...result, previous };
    });
}

if (process.argv[1] && pathToFileURL(await fs.realpath(process.argv[1])).href === import.meta.url) {
    try {
        const [action, ...args] = process.argv.slice(2);
        const commands = { init, pack, verify, activate, 'verify-export': verifyExport };
        requireValue(Object.hasOwn(commands, action), 'Use init, pack, verify or activate');
        const options = Object.create(null);
        for (let i = 0; i < args.length; i++) {
            const flag = args[i], key = flag.slice(2);
            requireValue(['--root', '--dist', '--build', '--shared-media', '--production'].includes(flag), 'Unknown flag: ' + flag);
            if (flag === '--shared-media') {
                requireValue(action === 'pack' && !Object.hasOwn(options, 'shared'), 'Unexpected feature flag');
                options.shared = true;
            } else if (flag === '--production') {
                requireValue(action !== 'init' && !Object.hasOwn(options, 'production'), 'Unexpected production flag');
                options.production = true;
            } else {
                const value = args[++i];
                requireValue(!Object.hasOwn(options, key) && value && !value.startsWith('--') &&
                    (key !== 'dist' || action === 'pack') && (action !== 'init' || key === 'root'), 'Invalid flag value');
                options[key] = value;
            }
        }
        process.stdout.write(json(await commands[action](options)));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
}
