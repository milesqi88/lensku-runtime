/**
 * tools/capture.js —— 从一个活着的浏览器抓一份 profile
 *
 *   node tools/capture.js <profile名> [--cdp http://localhost:9222]
 *
 * profile 是【浏览器画像】: 绑定的是"浏览器构建 + 本机硬件 + 系统设置",
 * 与具体测试目标无关。同一台机器测试多个目标时共用同一份 profile。
 *
 * ⚠️ profile 必须【抓】, 不能【推】。哪怕使用的是自定义 Chromium 构建，
 *    也不要照着配置文件手写 —— 配置只覆盖一部分字段(screen / jsHeapSizeLimit /
 *    window 属性名单 / CSS 属性清单 都不归它管), 而且补丁可能压根没生效。
 *    照配置写出来的快照是"浏览器从未吐出过的指纹", 错了还不报错。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const CDP = require('./cdp.js');
const PROBE = require('./fingerprint-probe.js');

const ROOT = path.resolve(__dirname, '..');

async function main() {
    const args = process.argv.slice(2);
    const name = args.find(a => !a.startsWith('--'));
    if (!name) {
        console.log('用法: node tools/capture.js <profile名> [--cdp http://localhost:9222] [--provenance <JSON>]');
        console.log('  --provenance  这份快照的出处, 一段【不透明】的 JSON, 本工具只存不解析。');
        console.log('                典型形态: {"source":"...","id":"...","hash":"sha256:..."}');
        console.log('                由浏览器运行器或环境管理器选填（普通 Chrome 留空即可）。');
        console.log('                自己起的普通浏览器不填即可 —— null 是正确状态, 不是缺口。');
        process.exit(1);
    }
    const cdpIdx = args.indexOf('--cdp');
    const base = cdpIdx >= 0 ? args[cdpIdx + 1] : 'http://localhost:9222';
    const provIdx = args.indexOf('--provenance');
    let provenance = null;
    if (provIdx >= 0) {
        try { provenance = JSON.parse(args[provIdx + 1]); }
        catch (e) { console.error(`--provenance 不是合法 JSON: ${e.message}`); process.exit(1); }
    }

    console.log(`连接 ${base} ...`);
    const cdp = await CDP.open(base);
    let fp;
    try { fp = await cdp.evaluate(PROBE); } finally { await cdp.close(); }

    const dir = path.join(ROOT, 'profiles', name);
    fs.mkdirSync(dir, { recursive: true });
    // 重抓时保留人工维护的字段 —— requires(运行要求)与 provenance(出处)不是抓来的,
    // 每次采集都重置回默认值会让人反复踩同一个坑。
    let prev = {};
    try { prev = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')); } catch (e) { }

    const manifest = {
        name,
        capturedAt: new Date().toISOString(),
        chromeVersion: fp.meta.chromeVersion,
        userAgent: fp.meta.userAgent,
        cdp: base,
        // 运行要求: 加载这份 profile 时 node 必须带的参数。
        // 目前只有 document.all 的 [[IsHTMLDDA]] 需要 —— 纯 JS 造不出来,
        // 只能靠 V8 natives 的 %GetUndetectable()。
        requires: prev.requires || { nodeFlags: [] },
        // 抓到的原始事实, 供 verify 比对(不直接喂进环境)
        facts: {
            windowOwnCount: fp.windowNames.own.length,
            windowKeysCount: fp.windowNames.keys.length,
            documentOwn: fp.documentNames.own,
            navigatorOwnCount: fp.navigatorNames.own.length,
            navigatorProtoOwnCount: fp.navigatorNames.protoOwn.length,
            computedStyleOwnCount: fp.computedStyle.ownCount,
            computedStyleKeysCount: fp.computedStyle.keysCount,
            computedStyleLength: fp.computedStyle.order.length,
            chromeKeys: fp.meta.chromeKeys,
            timezone: fp.meta.timezone,
            timezoneOffset: fp.meta.timezoneOffset
        },
        // 出处元数据: 可由外部浏览器管理器记录设备配置哈希，
        // 档案一变哈希就对不上, verify 直接判这份快照过期。
        // 出处: 这份快照【复刻的是哪台机器】。对本工具完全不透明 —— 只存、只比对哈希。
        // 这样 loki 不用知道任何具体浏览器的存在, 换个来源（官方 Chrome 或自定义 Chromium 构建）均可通用。
        provenance: provenance || prev.provenance || null
    };

    const files = {
        'manifest.json': manifest,
        'navigator.json': fp.navigator,
        'screen.json': fp.screen,
        'window.json': fp.window,
        'window-names.json': fp.windowNames,
        'window-descriptors.json': fp.windowDescriptors,
        'navigator-names.json': fp.navigatorNames,
        'computed-style.json': { values: fp.computedStyle.values, names: fp.computedStyle.names, order: fp.computedStyle.order },
        'plugins.json': fp.plugins,
        'perf-memory.json': fp.performanceMemory,
        'webgl.json': fp.webgl
    };
    for (const [f, data] of Object.entries(files)) {
        fs.writeFileSync(path.join(dir, f), JSON.stringify(data, null, 1));
    }

    console.log(`\n✅ 已写入 profiles/${name}/`);
    console.log(`   Chrome ${manifest.chromeVersion}`);
    console.log(`   window  自有 ${manifest.facts.windowOwnCount} / 可枚举 ${manifest.facts.windowKeysCount}`);
    console.log(`   document 自有 [${manifest.facts.documentOwn.join(', ')}]`);
    console.log(`   navigator 自有 ${manifest.facts.navigatorOwnCount} / 原型 ${manifest.facts.navigatorProtoOwnCount}`);
    console.log(`   计算样式 自有 ${manifest.facts.computedStyleOwnCount} / 索引 ${manifest.facts.computedStyleLength}`);
    console.log(`   screen  ${fp.screen.width}x${fp.screen.height} dpr=${fp.window.devicePixelRatio}`);
    console.log(`   plugins ${fp.plugins.length} 个`);
    console.log(`   perf.memory ${fp.performanceMemory ? fp.performanceMemory.jsHeapSizeLimit + ' (=' + Math.floor(fp.performanceMemory.jsHeapSizeLimit / 1048576) + ' MiB)' : '无'}`);
    if (manifest.provenance) {
        console.log(`   出处      ${manifest.provenance.source || '?'} / ${manifest.provenance.id || '?'}` +
            (manifest.provenance.hash ? `  ${String(manifest.provenance.hash).slice(0, 24)}…` : ''));
    }
    console.log(`\n   这些量会随显示器/缩放/浏览器版本/物理内存漂移 —— 用 tools/verify.js 定期对拍。`);
}

main().catch(e => { console.error('err:', e.message); process.exit(1); });
