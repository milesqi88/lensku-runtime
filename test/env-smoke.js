/**
 * test/env-smoke.js —— Core browser environment regression smoke tests (zero network, zero external dependencies)
 *
 * Verifies observable Web IDL / DOM / BOM invariants that browser scripts commonly inspect.
 * Run: npm test
 */
'use strict';

const assert = require('assert');
const vm = require('vm');
const { createRuntimeCode, runInRuntime } = require('../index.js');

function makeEnv(config) {
    const ctx = { console };
    vm.createContext(ctx);
    ctx.global = ctx;
    vm.runInContext(createRuntimeCode(config || {}), ctx, { filename: 'env-smoke' });
    return ctx;
}

let passed = 0;
function check(name, fn) {
    try {
        fn();
        passed++;
        console.log('ok   -', name);
    } catch (e) {
        console.error('FAIL -', name);
        throw e;
    }
}

const ctx = makeEnv();
const run = (code) => vm.runInContext(code, ctx);

/* ---------------- 1. Native Error fidelity ---------------- */
check('Error preserves message', () => {
    assert.strictEqual(run('new Error("boom").message'), 'boom');
});
check('Error preserves stack', () => {
    assert.ok(String(run('new Error("boom").stack')).includes('boom'));
});
check('Error prototype chain & instanceof', () => {
    assert.strictEqual(run('new Error("x") instanceof Error'), true);
    assert.strictEqual(run('new TypeError("x") instanceof Error'), true);
    assert.strictEqual(run('Error.prototype.name'), 'Error');
    assert.strictEqual(run('Error.prototype.message'), '');
    assert.strictEqual(run('Object.prototype.toString.call(new Error("x"))'), '[object Error]');
});
check('Error retains native toString shape', () => {
    assert.strictEqual(run('Function.prototype.toString.call(Error)'), 'function Error() { [native code] }');
});

/* ---------------- 2. DOM elements, attributes, reflection & queries ---------------- */
check('createElement("meta") returns clean element without external globals', () => {
    assert.doesNotThrow(() => run('document.createElement("meta")'));
    assert.strictEqual(run('document.createElement("meta").content'), '');
});
check('div.id is writable and discoverable via getElementById', () => {
    assert.strictEqual(run('(function(){ var d = document.createElement("div"); d.id = "smoke-div"; return d.id; })()'), 'smoke-div');
    assert.strictEqual(run('document.getElementById("smoke-div") !== null'), true);
    assert.strictEqual(run('document.getElementById("")'), null);
});
check('span.id shares attribute reflection table with getAttribute', () => {
    assert.strictEqual(run('(function(){ var s = document.createElement("span"); s.id = "smoke-span"; return s.getAttribute("id"); })()'), 'smoke-span');
});
check('Unknown tag query does not throw', () => {
    assert.doesNotThrow(() => run('document.getElementsByTagName("section")'));
    assert.strictEqual(run('document.getElementsByName("x").length'), 0);
});
check('iframe contentWindow lifecycle (null before append, Window after append, null after remove)', () => {
    assert.strictEqual(run(`(function(){
        var f = document.createElement('iframe');
        var before = f.contentWindow === null;
        var ret1 = document.body.appendChild(f) === f;
        var after = Object.prototype.toString.call(f.contentWindow) === '[object Window]';
        var ret2 = document.body.removeChild(f) === f;
        var removed = f.contentWindow === null;
        return before && ret1 && after && ret2 && removed;
    })()`), true);
});

/* ---------------- 3. Clean defaults (no hardcoded site/machine data) ---------------- */
check('localStorage and sessionStorage start empty by default', () => {
    assert.strictEqual(run('localStorage.length'), 0);
    assert.strictEqual(run('sessionStorage.length'), 0);
    assert.strictEqual(run('localStorage.getItem("missing")'), null);
    assert.strictEqual(run('(function(){ localStorage.setItem("k", "v"); var v = localStorage.getItem("k"); localStorage.removeItem("k"); return v; })()'), 'v');
});
check('HTMLAnchorElement derives baseURI dynamically and resolves relative URLs', () => {
    const tctx = makeEnv({ target: '_example' });
    const t = (code) => vm.runInContext(code, tctx);
    assert.strictEqual(t('document.createElement("a").baseURI'), 'https://example.com/some/page?a=1');
    assert.strictEqual(t('(function(){ var a = document.createElement("a"); a.href = "/docs?q=1#top"; return a.origin + "|" + a.pathname + "|" + a.search + "|" + a.hash; })()'),
        'https://example.com|/docs|?q=1|#top');
});
check('Canvas and OfflineAudioContext provide neutral defaults', () => {
    const dataUrl = run('document.createElement("canvas").toDataURL()');
    assert.strictEqual(dataUrl.startsWith('data:image/png;base64,'), true);
    assert.ok(dataUrl.length < 256, 'default canvas fallback should be minimal synthetic PNG');
    assert.strictEqual(run('document.createElement("canvas").getContext("webgl").getParameter(37445)'), 'WebKit');
    assert.strictEqual(run('new OfflineAudioContext().startRendering() instanceof Promise'), true);
});

/* ---------------- 4. document.all [[IsHTMLDDA]] ---------------- */
check('document.all [[IsHTMLDDA]] semantics (when --allow-natives-syntax is enabled)', () => {
    if (!run('lokiVm.memory.documentAllAvailable')) {
        console.log('     (skip: running without --allow-natives-syntax)');
        return;
    }
    assert.strictEqual(run('!!document.all'), false);
    assert.strictEqual(run('document.all == null'), true);
    assert.strictEqual(run('document.all !== undefined'), true);
    assert.strictEqual(run('typeof document.all'), 'undefined');
    assert.ok(run('document.all.length') >= 3);
});

/* ---------------- 5. Synthetic _example profile & CSS named properties ---------------- */
check('Synthetic _example profile loads cleanly with navigator own=0 and Blink CSS named getter', () => {
    const pctx = makeEnv({ profile: '_example' });
    const p = (code) => vm.runInContext(code, pctx);
    assert.strictEqual(p('Object.getOwnPropertyNames(navigator).length'), 0);
    assert.strictEqual(p('Object.getPrototypeOf(navigator.languages) === Array.prototype'), true);
    assert.strictEqual(p('Object.isFrozen(navigator.languages)'), true);
    assert.strictEqual(p('typeof window.chrome'), 'object');
    assert.deepStrictEqual(Array.from(p('Object.keys(window.chrome)')), ['loadTimes', 'csi', 'app']);
    assert.strictEqual(p('("align-content" in getComputedStyle(document.body))'), true);
    assert.strictEqual(p('Object.getOwnPropertyNames(getComputedStyle(document.body)).includes("align-content")'), false);
});

/* ---------------- 6. runInRuntime retains context on script exception ---------------- */
check('runInRuntime attaches partial runtimeContext when target script throws after writing cookie', () => {
    let caught = null;
    try {
        runInRuntime({
            code: 'document.cookie = "session_ready=1"; throw new Error("synthetic_boot_error");',
            config: { profile: '_example', target: '_example' },
            filename: 'synthetic-boot'
        });
    } catch (e) {
        caught = e;
    }
    assert.ok(caught, 'expected synthetic error to be thrown');
    assert.strictEqual(caught.message, 'synthetic_boot_error');
    assert.ok(caught.runtimeContext && caught.runtimeContext.document, 'expected runtimeContext to be preserved');
    assert.ok(caught.runtimeContext.document.cookie.includes('session_ready=1'));
});

console.log(`\nenv-smoke: ${passed}/${passed} passed`);
