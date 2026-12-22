import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { init, pack, verify, activate, verifyExport } from './cw-shared-media-stage.mjs';

async function fixture(t) {
    const fixtureRoot = await fs.mkdtemp(path.join(tmpdir(), 'bpmf-stage-test-'));
    t.after(() => fs.rm(fixtureRoot, { recursive: true, force: true }));
    const root = path.join(fixtureRoot, 'stage');
    await fs.mkdir(root);
    await init({ root });
    async function make(build, entries, shared = true) {
        const dest = path.join(fixtureRoot, build);
        await fs.mkdir(dest);
        const base = '/AiHankApps/bpmf/b/' + build;
        for (const [file, value] of Object.entries({
            'index.html': '<img src="' + base + '/art/main.webp"><img src="' + base + '/audio/official.mp3">',
            'BUILD.txt': 'build ' + build,
            'assets/demo.css': 'div{background:url("' + base + '/art/main.webp")}',
            'audio/official.mp3': 'official',
            ...(shared ? {
                'cw-shared-media-enabled.txt': JSON.stringify({ version: 1, app: 'bpmf', base: base + '/' }),
                'voice/bpmf/index.json': '{"version":"fixture","files":{"測":"bpmf/fixture.mp3"}}',
                'voice/bpmf/fixture.mp3': 'bpmf-audio',
                'voice/companions/yuanyuan/index.json': '{"version":"fixture","lines":[{"file":"fixture.mp3"}]}',
                'voice/companions/yuanyuan/fixture.mp3': 'companion-audio',
            } : {}),
            ...entries,
        })) {
            if (value === undefined) continue;
            const out = path.join(dest, file);
            await fs.mkdir(path.dirname(out), { recursive: true });
            await fs.writeFile(out, value);
        }
        return dest;
    }
    const stage = async (build, entries, shared = true) => pack({ root, build, dist: await make(build, entries, shared), shared });
    const read = async p => fs.readFile(path.join(root, p), 'utf8');
    const map = async build => JSON.parse(await read('b/' + build + '/media-map.json')).entries;
    return { root, fixtureRoot, make, stage, read, map };
}

const media = { 'art/main.webp': 'AB', 'voice/line.mp3.b64': 'YQ==' };

test('flag off copies legacy bytes and has no shared media map or pool', async t => {
    const f = await fixture(t);
    const result = await f.stage('v1', media, false);
    assert.deepEqual(result, { build: 'v1', shared: false, referenced: 0, added: 0 });
    await activate({ root: f.root, build: 'v1' });
    assert.equal(await f.read('index.html'), await f.read('b/v1/index.html'));
    assert.equal(await f.read('BUILD.txt'), 'build v1');
    assert.equal(await f.read('b/v1/art/main.webp'), 'AB');
    await assert.rejects(f.read('b/v1/media-map.json'), /ENOENT/);
    await assert.rejects(fs.readdir(path.join(f.root, 'media')), /ENOENT/);
});

test('identical generations add zero objects; one changed byte adds exactly one', async t => {
    const f = await fixture(t);
    assert.equal((await f.stage('v1', media)).added, 4);
    assert.equal((await f.stage('v2', media)).added, 0);
    assert.equal((await f.stage('v3', { ...media, 'art/main.webp': 'AC' })).added, 1);
    const manifest = await f.map('v3');
    assert.match(manifest['voice/line.mp3.b64'], /\/media\/[a-f0-9]{64}\.mp3\.b64$/);
    assert.equal(await f.read('b/v3/audio/official.mp3'), 'official');
    assert((await f.read('b/v3/index.html')).includes(manifest['art/main.webp']));
    assert((await f.read('b/v3/index.html')).includes('/b/v3/audio/official.mp3'));
    assert((await f.read('b/v3/assets/demo.css')).includes(manifest['art/main.webp']));
    await assert.rejects(pack({ root: f.root, dist: path.join(f.fixtureRoot, 'v3'), build: 'v3', shared: true }), /already exists/);
});

test('deleted current entry stays available for old build and verified rollback', async t => {
    const f = await fixture(t);
    await f.stage('v1', media);
    await f.stage('v2', { 'art/main.webp': 'AB' });
    assert.equal((await f.map('v2'))['voice/line.mp3.b64'], undefined);
    const old = (await f.map('v1'))['voice/line.mp3.b64'];
    assert.equal(await f.read('media/' + path.basename(old)), 'YQ==');
    await activate({ root: f.root, build: 'v1' });
    await activate({ root: f.root, build: 'v2' });
    assert.equal(await f.read('BUILD.txt'), 'build v2');
    await activate({ root: f.root, build: 'v1' });
    assert.equal(await f.read('BUILD.txt'), 'build v1');
    assert.equal(JSON.parse(await f.read('.cw-active.json')).previous, 'v2');
});

test('corrupt/missing pool and absent map entry reject activation without advancing root; restored bytes pass', async t => {
    const f = await fixture(t);
    await f.stage('v1', media);
    await activate({ root: f.root, build: 'v1' });
    await f.stage('v2', { ...media, 'art/main.webp': 'AC' });
    const p = path.join(f.root, 'media', path.basename((await f.map('v2'))['art/main.webp']));
    await fs.writeFile(p, ' tampered ');
    await assert.rejects(activate({ root: f.root, build: 'v2' }), /Tampered media object/);
    await assert.rejects(f.stage('v3', { ...media, 'art/main.webp': 'AC' }), /Tampered media object/);
    await fs.unlink(p);
    await assert.rejects(verify({ root: f.root, build: 'v2' }), /ENOENT/);
    await fs.writeFile(p, 'AC');
    const mapPath = 'b/v2/media-map.json', original = await f.read(mapPath);
    const altered = JSON.parse(original);
    delete altered.entries['art/main.webp'];
    await fs.writeFile(path.join(f.root, mapPath), JSON.stringify(altered));
    await assert.rejects(activate({ root: f.root, build: 'v2' }), /Tampered build file/);
    assert.equal(await f.read('BUILD.txt'), 'build v1');
    assert.equal(JSON.parse(await f.read('.cw-active.json')).current, 'v1');
    await fs.writeFile(path.join(f.root, mapPath), original);
    await activate({ root: f.root, build: 'v2' });
    assert.equal(await f.read('BUILD.txt'), 'build v2');
});

test('rejects unsafe roots, build IDs, and symbolic dist content', async t => {
    const f = await fixture(t);
    const dist = await f.make('v1', media);
    await assert.rejects(pack({ root: f.fixtureRoot, dist, build: 'v1', shared: true }), /ENOENT/);
    await assert.rejects(pack({ root: f.root, dist, build: '../bad', shared: true }), /Invalid build id/);
    await fs.symlink(path.join(dist, 'art/main.webp'), path.join(dist, 'art/bad.webp'));
    await assert.rejects(pack({ root: f.root, dist, build: 'v1', shared: true }), /Not a regular file/);
    assert.deepEqual(await fs.readdir(path.join(f.root, 'b')), []);
});

test('opts in at compile and stage together; malformed marker fails', async t => {
    const f = await fixture(t);
    const on = await f.make('on', media), off = await f.make('off', media, false);
    await assert.rejects(pack({ root: f.root, dist: on, build: 'on', shared: false }), /does not match/);
    await assert.rejects(pack({ root: f.root, dist: off, build: 'off', shared: true }), /does not match/);
    await fs.writeFile(path.join(on, 'cw-shared-media-enabled.txt'), 'wrong mode');
    await assert.rejects(pack({ root: f.root, dist: on, build: 'on', shared: true }), /Invalid compiled marker/);
});

test('CLI runs via symlinked script path', async t => {
    const f = await fixture(t);
    const { execFileSync } = await import('node:child_process');
    const { fileURLToPath } = await import('node:url');
    const alias = path.join(f.fixtureRoot, 'alias.mjs'), root = path.join(f.fixtureRoot, 'second-stage');
    await fs.mkdir(root);
    await fs.symlink(fileURLToPath(new URL('./cw-shared-media-stage.mjs', import.meta.url)), alias);
    assert.deepEqual(JSON.parse(execFileSync(process.execPath, [alias, 'init', '--root', root], { encoding: 'utf8' })), { initialized: true });
});

test('fails closed on static and voice dependencies missing from the selected payload set', async t => {
    const f = await fixture(t);
    await f.stage('good', media);
    await activate({ root: f.root, build: 'good' });
    const badCss = 'a{background:url("/AiHankApps/bpmf/b/bad-css/art/missing.webp")}';
    await assert.rejects(f.stage('bad-css', { ...media, 'assets/demo.css': badCss }), /Unmapped eligible URL/);
    const fakeShared = 'a{background:url("/AiHankApps/bpmf/media/' + 'a'.repeat(64) + '.webp")}';
    await assert.rejects(f.stage('bad-shared', { ...media, 'assets/demo.css': fakeShared }), /Unmapped shared URL/);
    const bpmfIndex = 'voice/bpmf/index.json';
    await assert.rejects(f.stage('bad-voice', { ...media, [bpmfIndex]: JSON.stringify({ version: 'fixture', files: { '測': 'bpmf/missing.mp3' } }) }),
        /Invalid or unmapped voice entry/);
    const companion = 'voice/companions/yuanyuan/index.json';
    await assert.rejects(f.stage('bad-companion', { ...media, [companion]: JSON.stringify({ version: 'fixture', lines: [{ file: '../line.mp3.b64' }] }) }),
        /Malformed Yuanyuan voice index/);
    assert.equal(await f.read('BUILD.txt'), 'build good');
    await f.stage('restored', { ...media, 'voice/bpmf/missing.mp3': 'restored',
        [bpmfIndex]: JSON.stringify({ version: 'fixture', files: { '測': 'bpmf/missing.mp3' } }) });
    await activate({ root: f.root, build: 'restored' });
    assert.equal(await f.read('BUILD.txt'), 'build restored');
});

test('rejects paths the runtime cannot address and a wholly missing shipped voice index', async t => {
    const f = await fixture(t);
    await assert.rejects(f.stage('hidden', { ...media, 'art/.hidden/p.webp': 'x' }), /Invalid shared media path/);
    await assert.rejects(f.stage('no-bpmf', { ...media, 'voice/bpmf/index.json': undefined }), /Missing required voice index/);
    await assert.rejects(f.stage('no-companion', { ...media, 'voice/companions/yuanyuan/index.json': undefined }), /Missing required voice index/);
});

test('compiled marker and launcher closure bind the actual selected build before activation', async t => {
    const f = await fixture(t);
    const current = await f.make('origin', media);
    await pack({ root: f.root, dist: current, build: 'origin', shared: true });
    await activate({ root: f.root, build: 'origin' });
    await assert.rejects(pack({ root: f.root, dist: current, build: 'wrong', shared: true }), /marker does not match/);
    const v = '/AiHankApps/bpmf/b/next/';
    const html = '<script type="module" src="' + v + 'assets/app.js"></script><link rel="stylesheet" href="' + v + 'assets/main.css">';
    await assert.rejects(f.stage('missing-js', { ...media, 'index.html': html.replaceAll('/next/', '/missing-js/') }), /Launcher reference/);
    await assert.rejects(f.stage('missing-css', { ...media, 'index.html': html.replaceAll('/next/', '/missing-css/'), 'assets/app.js': 'void 0' }), /Launcher reference/);
    await assert.rejects(f.stage('other-base', { ...media, 'index.html': html.replaceAll('/next/', '/origin/') }), /Launcher reference/);
    await assert.rejects(f.stage('empty', { ...media, 'art/main.webp': '' }), /Empty shared media/);
    assert.equal(await f.read('BUILD.txt'), 'build origin');
    await f.stage('next', { ...media, 'index.html': html, 'assets/app.js': 'void 0', 'assets/main.css': 'body{}' });
    await activate({ root: f.root, build: 'next' });
    assert.equal(await f.read('BUILD.txt'), 'build next');
});

test('rejects empty index contents, missing versions and out-of-format BPMF keys', async t => {
    const f = await fixture(t);
    for (const [i, value] of [
        { version: 'fixture', files: {} },
        { files: { '測': 'bpmf/fixture.mp3' } },
        { version: 'fixture', files: { '測': 'bpmf/nested/fixture.mp3' } },
    ].entries()) {
        await assert.rejects(f.stage('bad-bpmf-' + i, { ...media, 'voice/bpmf/index.json': JSON.stringify(value) }), /Malformed BPMF voice index/);
    }
    await assert.rejects(f.stage('empty-companion', { ...media,
        'voice/companions/yuanyuan/index.json': JSON.stringify({ version: 'fixture', lines: [] }) }), /Malformed Yuanyuan voice index/);
});

const markerFile = 'cw-shared-media-enabled.txt';
function prodMarker(build) {
    return { version: 2, app: 'bpmf', build, base: '/AiHankApps/bpmf/b/' + build + '/', mode: 'shared', audience: 'production' };
}

test('production stage binds marker and explicit mode, not local or legacy', async t => {
    const f = await fixture(t);
    const dist = await f.make('prod', { ...media, [markerFile]: JSON.stringify(prodMarker('prod')) });
    const local = await f.make('local', media);
    await assert.rejects(pack({ root: f.root, dist, build: 'prod', shared: true }), /does not match/);
    await assert.rejects(pack({ root: f.root, dist, build: 'prod', production: true }), /requires shared media/);
    await assert.rejects(pack({ root: f.root, dist: local, build: 'local', shared: true, production: true }), /does not match/);
    for (const wrong of [{app:'bpmf-write'}, {build:'other'}, {base:'/wrong/'}, {audience:'local'}, {mode:'legacy'}]) {
        await fs.writeFile(path.join(dist, markerFile), JSON.stringify({...prodMarker('prod'), ...wrong}));
        await assert.rejects(pack({ root: f.root, dist, build: 'prod', shared: true, production: true }), /does not match/);
    }
    await fs.writeFile(path.join(dist, markerFile), JSON.stringify(prodMarker('prod')));
    await pack({ root: f.root, dist, build: 'prod', shared: true, production: true });
    await assert.rejects(verify({ root: f.root, build: 'prod' }), /expected mode/);
    await assert.rejects(activate({ root: f.root, build: 'prod' }), /expected mode/);
    assert.deepEqual(await verify({ root: f.root, build: 'prod', production: true }), {build:'prod', shared:true});
    await activate({ root: f.root, build: 'prod', production: true });
    assert.equal(await f.read('BUILD.txt'), 'build prod');
});

test('production no-change, changed/deleted objects and rollback keep old release playable', async t => {
    const f = await fixture(t);
    const put = async (build, changes) => pack({ root: f.root, build, shared: true, production: true,
        dist: await f.make(build, { ...media, ...changes, [markerFile]: JSON.stringify(prodMarker(build)) }) });
    const opts = {root:f.root, production:true};
    await put('prod1', {});
    await activate({...opts, build:'prod1'});
    assert.equal((await put('prod2', {})).added, 0);
    const a = await f.map('prod1'), b = await f.map('prod2');
    assert.deepEqual(a, b);
    assert.equal((await put('prod3', {'art/main.webp':'updated', 'voice/line.mp3.b64':undefined})).added, 1);
    const c = await f.map('prod3');
    assert.notEqual(a['art/main.webp'], c['art/main.webp']);
    assert.equal(c['voice/line.mp3.b64'], undefined);
    assert.equal(await f.read(a['voice/line.mp3.b64'].replace('/AiHankApps/bpmf/', '')), 'YQ==');
    assert.equal(await f.read('b/prod3/audio/official.mp3'), 'official');
    await activate({...opts, build:'prod3'});
    await verify({...opts, build:'prod1'});
    await activate({...opts, build:'prod1'});
    assert.equal(await f.read('BUILD.txt'), 'build prod1');
    assert.match(await f.read('index.html'), /\/b\/prod1\/audio\/official\.mp3/);
});

test('production rejects old-version and unversioned media in CSS and HTML but keeps official audio', async t => {
    const f = await fixture(t);
    const badUrls = ['/AiHankApps/bpmf/b/old/art/main.webp', '/AiHankApps/bpmf/art/main.webp',
        '/art/main.webp', '../voice/bpmf/fixture.mp3', '/art/main%2Ewebp', '/AiHankApps/bpmf-write/media/' + 'a'.repeat(64) + '.mp3'];
    for (const [i, url] of badUrls.entries()) {
        const build = 'bad' + i;
        const key = i % 2 ? 'assets/demo.css' : 'extra.html';
        const body = i % 2 ? 'div{background:url("' + url + '")}' : '<img src="' + url + '">';
        const dist = await f.make(build, {...media, [markerFile]: JSON.stringify(prodMarker(build)), [key]: body});
        await assert.rejects(pack({root:f.root, build, dist, shared:true, production:true}), /Eligible media URL outside/);
    }
});

test('production export CLI checks active pointer, exact root and exported media bytes', async t => {
    const f = await fixture(t), build = 'export';
    const dist = await f.make(build, {...media, [markerFile]: JSON.stringify(prodMarker(build))});
    const opts = {root:f.root, build, production:true};
    await pack({...opts, dist, shared:true});
    await assert.rejects(verifyExport(opts), /ENOENT/);
    await activate(opts);
    assert.deepEqual(await verifyExport(opts), {build, shared:true, production:true});
    await assert.rejects(verifyExport({...opts, production:false}), /requires production/);
    const exported = path.join(f.fixtureRoot, 'public');
    await fs.mkdir(exported);
    for (const key of ['b', 'media', 'index.html', 'BUILD.txt']) await fs.cp(path.join(f.root,key), path.join(exported,key), {recursive:true});
    assert.deepEqual(await verifyExport({...opts, root:exported}), {build, shared:true, production:true});
    await fs.writeFile(path.join(exported,'index.html'), 'different');
    await assert.rejects(verifyExport({...opts, root:exported}), /root differs/);
    await fs.copyFile(path.join(f.root,'index.html'),path.join(exported,'index.html'));
    await fs.writeFile(path.join(exported,'media','a'.repeat(64)+'.webp'),'different');
    await assert.rejects(verifyExport({...opts, root:exported}), /Invalid export media object/);
});
