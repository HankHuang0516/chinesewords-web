import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const BASE = '/AiHankApps/bpmf/';
const MAP = 'media-map.json';
const MARKER = '.cw-local-only';
const COMPILED_MARKER = 'cw-shared-media-enabled.txt';
const buildBase = build => BASE + 'b/' + build + '/';
async function checkCompiledMarker(folder, build, production) {
    let marker;
    try { marker = JSON.parse(await file(path.join(folder, COMPILED_MARKER))); }
    catch { throw Error('Invalid compiled marker'); }
    const identity = record(marker) && marker.app === 'bpmf' && marker.base === buildBase(build);
    const mode = production ? marker?.version === 2 && Object.keys(marker).length === 6 &&
        marker.build === build && marker.mode === 'shared' && marker.audience === 'production'
        : marker?.version === 1 && Object.keys(marker).length === 3;
    requireValue(identity && mode, 'Compiled marker does not match selected build or mode');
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
const MARKER_TEXT = 'BPMF disposable local staging only\n';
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

async function check(dir, media, seal, build, production) {
    requireValue(record(seal) && seal.version === 1 && typeof seal.shared === 'boolean' && record(seal.files), 'Malformed build seal');
    requireValue(seal.production === (production ? true : undefined) && (!production || seal.shared), 'Staged build mode does not match expected mode');
    const keys = Object.keys(seal.files);
    requireValue(keys.includes('index.html') && keys.every(k => relative(k) && HASH.test(seal.files[k])), 'Malformed build closure');
    const actual = await walk(dir);
    requireValue(actual.length === keys.length && actual.every(key => Object.hasOwn(seal.files, key)), 'Build files missing or unexpected');
    for (const key of actual) requireValue(hash(await file(path.join(dir, key))) === seal.files[key], 'Tampered build file: ' + key);
    if (!seal.shared) {
        requireValue(!actual.includes(MAP) && !actual.includes(COMPILED_MARKER), 'Legacy build contains shared-media files');
        return;
    }
    await checkCompiledMarker(dir, build, production);
    checkLauncher((await file(path.join(dir, 'index.html'))).toString('utf8'), build, actual);
    const manifest = JSON.parse(await file(path.join(dir, MAP)));
    requireValue(record(manifest) && Object.keys(manifest).length === 2 && manifest.version === 1 && record(manifest.entries), 'Malformed media map');
    requireValue(Object.keys(manifest.entries).length > 0 && !actual.some(ext), 'Unexpected staged media layout');
    requireValue(Array.isArray(seal.mediaKeys) && seal.mediaKeys.length === Object.keys(manifest.entries).length &&
        new Set(seal.mediaKeys).size === seal.mediaKeys.length &&
        seal.mediaKeys.every(k => Object.hasOwn(manifest.entries, k)), 'Missing or extra media map entry');
    const objects = new Set(Object.entries(manifest.entries).map(([key, url]) => objectName(key, url)));
    for (const name of objects) {
        const bytes = await file(path.join(media, name));
        requireValue(bytes.length > 0 && hash(bytes) === name.slice(0, 64), 'Tampered media object: ' + name);
    }
    const prefix = BASE + 'b/' + build + '/';
    for (const key of actual.filter(key => key.endsWith('.css') || key.endsWith('.html'))) {
        transformUrls(key, await file(path.join(dir, key)), url => {
            if (url.startsWith(BASE + 'media/')) {
                requireValue(objects.has(url.slice((BASE + 'media/').length)), 'Unmapped shared URL in ' + key);
            }
            requireValue(!versionedMediaKey(url, prefix), 'Unrewritten eligible URL in ' + key);
            if (production) requireValue(!strayMediaUrl(url), 'Eligible media URL outside selected build in ' + key);
            return url;
        });
    }
    const knownIndexes = new Map([
        ['voice/bpmf/index.json', value => {
            requireValue(record(value) && typeof value.version === 'string' && value.version.trim() &&
                record(value.files) && Object.keys(value.files).length &&
                Object.values(value.files).every(name => typeof name === 'string' &&
                    /^bpmf\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.mp3(?:\.b64)?$/.test(name)), 'Malformed BPMF voice index');
            return Object.values(value.files).map(name => ['voice/', name]);
        }],
        ['voice/companions/yuanyuan/index.json', value => {
            requireValue(record(value) && typeof value.version === 'string' && value.version.trim() &&
                Array.isArray(value.lines) && value.lines.length &&
                value.lines.every(line => record(line) && typeof line.file === 'string' &&
                    /^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.mp3(?:\.b64)?$/.test(line.file)), 'Malformed Yuanyuan voice index');
            return value.lines.map(line => ['voice/companions/yuanyuan/', line?.file]);
        }],
    ]);
    for (const [key, readIndex] of knownIndexes) {
        requireValue(actual.includes(key), 'Missing required voice index: ' + key);
        const index = JSON.parse(await file(path.join(dir, key)));
        for (const [folder, name] of readIndex(index)) {
            requireValue(relative(name) && ext(folder + name) && Object.hasOwn(manifest.entries, folder + name),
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

// Production never leaves a nested, stale-version, or unversioned eligible reference.
function strayMediaUrl(url) {
    if (/^(?:data|blob):/i.test(url)) return false;
    try {
        const parsed = new URL(url, 'https://eclawbot.com' + BASE);
        const pathname = decodeURIComponent(parsed.pathname);
        if (/^\/AiHankApps\/[^/]+\/media\/[a-f0-9]{64}\.(?:webp|mp3(?:\.b64)?)$/.test(pathname)) {
            return parsed.origin !== 'https://eclawbot.com' || !url.startsWith(BASE + 'media/');
        }
        const logical = pathname.match(/(?:^|\/)((?:art|voice)\/.+)$/)?.[1];
        return !!logical && !!ext(logical);
    } catch {
        return /(?:^|\/)(?:art|voice)\//.test(url);
    }
}

function rewritten(key, data, entries, build) {
    const prefix = BASE + 'b/' + build + '/';
    return transformUrls(key, data, url => {
        const logical = versionedMediaKey(url, prefix);
        if (logical === null) return url;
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
    requireValue(!production || shared, 'Production mode requires shared media');
    const root = await localRoot(input);
    requireValue(typeof dist === 'string' && dist.length > 0 && (await fs.lstat(path.resolve(dist))).isDirectory(), 'Invalid dist directory');
    const source = await fs.realpath(dist);
    requireValue(source !== root && !source.startsWith(root + '/') && !root.startsWith(source + '/'), 'Dist and stage must be separate');
    return lock(root, async () => {
        const { builds, seals, media } = await layout(root, true);
        const final = path.join(builds, build), sealFile = path.join(seals, build + '.json');
        requireValue(!await exists(final) && !await exists(sealFile), 'Build already exists');
        const keys = await walk(source);
        requireValue(keys.includes('index.html') && !keys.includes(MAP), 'Missing build entry or reserved media map');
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
                const body = json({ version: 1, entries });
                await fs.writeFile(path.join(temp, MAP), body, { flag: 'wx' });
                files[MAP] = hash(body);
            }
            for (const key of keys) {
                if (Object.hasOwn(entries, key)) continue;
                const raw = await file(path.join(source, key)), data = shared ? rewritten(key, raw, entries, build) : raw;
                const out = path.join(temp, key);
                await fs.mkdir(path.dirname(out), { recursive: true });
                await fs.writeFile(out, data, { flag: 'wx' });
                files[key] = hash(data);
            }
            const seal = { version: 1, shared, files, mediaKeys: Object.keys(entries), ...(production ? { production: true } : {}) };
            await check(temp, media, seal, build, production);
            await fs.rename(temp, final);
            await atomicFile(sealFile, json(seal));
            return { build, shared, referenced: objects.size, added: added.size };
        } finally { await fs.rm(temp, { force: true, recursive: true }); }
    });
}

async function verifyAt(root, build, production) {
    const { builds, seals, media } = await layout(root, false);
    const seal = JSON.parse(await file(path.join(seals, build + '.json')));
    const folder = await directory(path.join(builds, build));
    if (seal.shared) await directory(media);
    await check(folder, media, seal, build, production);
    return { build, shared: seal.shared };
}

export async function verify({ root: input, build, production = false }) {
    buildId(build);
    return verifyAt(await localRoot(input), build, production);
}

export async function verifyExport({ root: input, build, production = false }) {
    buildId(build);
    requireValue(production, 'Export verification requires production mode');
    const root = await localRoot(input, true);
    const folder = await directory(path.join(await directory(path.join(root, 'b')), build));
    const media = await directory(path.join(root, 'media'));
    const stageMarker = await exists(path.join(root, MARKER));
    if (stageMarker) {
        await localRoot(root);
        await verifyAt(root, build, true);
        const active = JSON.parse(await file(path.join(root, '.cw-active.json')));
        requireValue(record(active) && active.version === 1 && active.current === build, 'Export is not the active build');
    } else {
        // Public export omits private seals. Validate structural closure and content-addressed media.
        // The publisher verifies the private sealed stage before copying these files.
        const manifest = JSON.parse(await file(path.join(folder, MAP)));
        requireValue(record(manifest?.entries), 'Malformed media map');
        const files = Object.create(null);
        for (const key of await walk(folder)) files[key] = hash(await file(path.join(folder, key)));
        await check(folder, media, { version: 1, shared: true, production: true, files,
            mediaKeys: Object.keys(manifest.entries) }, build, true);
    }
    for (const key of ['index.html', 'BUILD.txt']) {
        requireValue((await file(path.join(root, key))).equals(await file(path.join(folder, key))),
            'Export root differs from selected build: ' + key);
    }
    for (const key of await walk(media)) {
        requireValue(/^[a-f0-9]{64}\.(?:webp|mp3(?:\.b64)?)$/.test(key) &&
            hash(await file(path.join(media, key))) === key.slice(0,64), 'Invalid export media object: ' + key);
    }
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
        requireValue(Object.hasOwn(commands, action), 'Use init, pack, verify, activate or verify-export');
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
