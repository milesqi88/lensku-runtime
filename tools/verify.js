/**
 * tools/verify.js —— 把存下来的 profile 跟【当前活着的浏览器】对拍
 *
 *   node tools/verify.js <profile名> [--cdp http://localhost:9222]
 *
 * 为什么这个工具值得当一等公民:
 *   快照会过期, 而且【不报错、只是悄悄算错】。实战里踩过两次:
 *     · 机器重启后显示器缩放变了, screen 从 2560x1440 变成 3072x1728,
 *       快照没跟着更新 —— 结果对着字节 diff 追了半天假差异。
 *     · 浏览器换了个版本, window 的自有属性名单跟着变, 计数对不上。
 *   与其事后 diff 字节, 不如事前一条命令告诉你"哪几项漂了"。
 *
 * 退出码: 0 = 一致; 1 = 有漂移(可直接用在 CI / 跑任务前的前置检查)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const CDP = require('./cdp.js');
const PROBE = require('./fingerprint-probe.js');

const ROOT = path.resolve(__dirname, '..');

function read(dir, f) {
    const p = path.join(dir, f);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

const drifts = [];
function cmp(label, stored, live, opts) {
    opts = opts || {};
    const a = JSON.stringify(stored), b = JSON.stringify(live);
    if (a === b) return;
    drifts.push({ label, stored, live, severity: opts.severity || 'high' });
}
function cmpList(label, stored, live) {
    stored = stored || []; live = live || [];
    const S = new Set(stored), L = new Set(live);
    const gone = stored.filter(x => !L.has(x));
    const added = live.filter(x => !S.has(x));
    if (!gone.length && !added.length) return;
    drifts.push({ label, stored: `${stored.length} 项`, live: `${live.length} 项`,
        detail: (gone.length ? `少了: ${gone.slice(0, 8).join(', ')}${gone.length > 8 ? ' …' : ''}` : '') +
                (added.length ? `${gone.length ? ' | ' : ''}多了: ${added.slice(0, 8).join(', ')}${added.length > 8 ? ' …' : ''}` : ''),
        severity: 'high' });
}

async function main() {
    const args = process.argv.slice(2);
    const name = args.find(a => !a.startsWith('--'));
    if (!name) { console.log('用法: node tools/verify.js <profile名> [--cdp http://localhost:9222]'); process.exit(1); }
    const cdpIdx = args.indexOf('--cdp');
    const base = cdpIdx >= 0 ? args[cdpIdx + 1] : 'http://localhost:9222';
    const phIdx = args.indexOf('--provenance-hash');
    const expectHash = phIdx >= 0 ? args[phIdx + 1] : null;

    const dir = path.join(ROOT, 'profiles', name);
    if (!fs.existsSync(dir)) { console.error(`没有这个 profile: profiles/${name}/ —— 先跑 tools/capture.js`); process.exit(1); }
    const manifest = read(dir, 'manifest.json');

    console.log(`对拍 profile "${name}"  (抓于 ${manifest.capturedAt}, Chrome ${manifest.chromeVersion})`);
    const cdp = await CDP.open(base);
    let fp;
    try { fp = await cdp.evaluate(PROBE); } finally { await cdp.close(); }

    // --- 浏览器版本与时区 ---
    cmp('Chrome 版本', manifest.chromeVersion, fp.meta.chromeVersion);
    if (manifest.facts && manifest.facts.timezone !== undefined) {
        cmp('时区', manifest.facts.timezone, fp.meta.timezone);
        cmp('时区偏移', manifest.facts.timezoneOffset, fp.meta.timezoneOffset);
    }

    // --- 最爱漂的两类: 显示器 / 内存 ---
    const screen = read(dir, 'screen.json'), win = read(dir, 'window.json');
    Object.keys(screen || {}).forEach(k => cmp(`screen.${k}`, screen[k], fp.screen[k]));
    Object.keys(win || {}).forEach(k => cmp(`window.${k}`, win[k], fp.window[k]));

    const mem = read(dir, 'perf-memory.json');
    if (mem && fp.performanceMemory) {
        // 只比 jsHeapSizeLimit: total/used 每次都不一样, 比了没意义
        cmp('performance.memory.jsHeapSizeLimit', mem.jsHeapSizeLimit, fp.performanceMemory.jsHeapSizeLimit);
    } else if (!!mem !== !!fp.performanceMemory) {
        cmp('performance.memory 是否存在', !!mem, !!fp.performanceMemory);
    }

    // --- 名单类: 跟浏览器构建走 ---
    const wn = read(dir, 'window-names.json');
    if (wn) {
        cmpList('window 自有属性名单', wn.own, fp.windowNames.own);
        cmpList('window 可枚举名单', wn.keys, fp.windowNames.keys);
    }
    const nn = read(dir, 'navigator-names.json');
    if (nn) cmpList('Navigator.prototype 名单', nn.protoOwn, fp.navigatorNames.protoOwn);

    const cs = read(dir, 'computed-style.json');
    if (cs) {
        cmpList('计算样式 属性名单', Object.keys(cs.values), Object.keys(fp.computedStyle.values));
        cmp('计算样式 索引项数', (cs.order || []).length, fp.computedStyle.order.length);
    }

    // --- navigator 身份 ---
    const nav = read(dir, 'navigator.json');
    if (nav) Object.keys(nav).forEach(k => cmp(`navigator.${k}`, nav[k], fp.navigator[k]));

    // --- WebGL ---
    const gl = read(dir, 'webgl.json');
    if (gl && fp.webgl) {
        ['vendor', 'renderer', 'unmaskedVendor', 'unmaskedRenderer', 'version'].forEach(k => cmp(`webgl.${k}`, gl[k], fp.webgl[k]));
        cmpList('webgl 扩展名单', gl.extensions, fp.webgl.extensions);
    }

    // --- plugins ---
    const pl = read(dir, 'plugins.json');
    if (pl) cmpList('plugins 名单', pl.map(p => p.name), fp.plugins.map(p => p.name));

    // --- 出处 ---
    // 这份快照记着"复刻的是哪台机器"。调用方(产生这个浏览器的那一方)可以传当前的哈希来对拍:
    // 机器的定义变了(换了显卡预设/换了 seed/改了 UA), 哈希就不一样 —— 快照即便与【当前浏览器】
    // 一致也没用, 因为当前浏览器已经不是原来那台了。这一条靠字段比对是发现不了的。
    const prov = manifest.provenance;
    if (prov) {
        console.log(`  出处: ${prov.source || '?'} / ${prov.id || '?'}` +
            (prov.hash ? `  ${String(prov.hash).slice(0, 24)}…` : ''));
    }
    if (expectHash) {
        if (!prov || !prov.hash) {
            drifts.push({ label: '出处', stored: '(这份快照没记出处)', live: expectHash.slice(0, 24) + '…' });
        } else if (prov.hash !== expectHash) {
            drifts.push({ label: '出处哈希(机器的定义变了)', stored: prov.hash.slice(0, 24) + '…', live: expectHash.slice(0, 24) + '…' });
        }
    }

    console.log('');
    if (!drifts.length) {
        console.log('✅ 无漂移, profile 与当前浏览器一致。');
        process.exit(0);
    }
    console.log(`❌ 发现 ${drifts.length} 处漂移 —— 这份 profile 已经不能代表当前浏览器了:\n`);
    drifts.forEach(d => {
        console.log(`  · ${d.label}`);
        console.log(`      存档: ${typeof d.stored === 'string' ? d.stored : JSON.stringify(d.stored)}`);
        console.log(`      实时: ${typeof d.live === 'string' ? d.live : JSON.stringify(d.live)}`);
        if (d.detail) console.log(`      ${d.detail}`);
    });
    console.log(`\n重抓: node tools/capture.js ${name}`);
    process.exit(1);
}

main().catch(e => { console.error('err:', e.message); process.exit(1); });
