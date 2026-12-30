/**
 * src/LokiVm/loader.js —— 把 profile / target 展开成注入 vm 的前置代码
 *
 * 两个【互相独立】的轴, 不要混:
 *
 *   profile  = 浏览器画像。绑定"浏览器构建 + 本机硬件 + 系统设置"。
 *              canvas / webgl / screen / dpr / navigator / CSS 名单 / plugins /
 *              jsHeapSizeLimit —— 这些与具体测试目标无关。
 *              同一台机器测试多个目标时共用同一份 profile。
 *
 *   target   = 站点适配层。location / cookie / 站点独有的补桩 / 算法文件版本。
 *
 * 按单一目标轴切分会导致同机配置重复维护;
 * 而显示器缩放一变(实战中发生过), 得同时改 N 份副本 —— 且不报错, 只是悄悄算错。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

function readJson(p) {
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}
function assign(lines, key, value) {
    if (value === null || value === undefined) return;
    lines.push(`lokiVm.memory.${key} = ${JSON.stringify(value)};`);
}

/** profile 文件名 → lokiVm.memory 键 的映射(显式声明, 别靠约定猜) */
function loadProfile(name, lines, report) {
    const dir = path.join(ROOT, 'profiles', name);
    if (!fs.existsSync(dir)) {
        throw new Error(`找不到 profile "${name}" (profiles/${name}/)。先跑: node tools/capture.js ${name}`);
    }
    const manifest = readJson(path.join(dir, 'manifest.json')) || {};

    // 运行要求: 缺了就直接报错, 别让人下次再踩一遍
    const need = (manifest.requires && manifest.requires.nodeFlags) || [];
    const have = process.execArgv || [];
    const missing = need.filter(f => !have.includes(f));
    if (missing.length) {
        throw new Error(
            `profile "${name}" 要求 node 带这些参数, 但当前进程没有: ${missing.join(' ')}\n` +
            `  例如 document.all 的 [[IsHTMLDDA]] 纯 JS 造不出来, 只能靠 V8 natives 的 %GetUndetectable(),\n` +
            `  那就必须 node --allow-natives-syntax。`);
    }

    const nav = readJson(path.join(dir, 'navigator.json'));
    const screen = readJson(path.join(dir, 'screen.json'));
    const win = readJson(path.join(dir, 'window.json'));
    const cs = readJson(path.join(dir, 'computed-style.json'));
    const plugins = readJson(path.join(dir, 'plugins.json'));
    const mem = readJson(path.join(dir, 'perf-memory.json'));
    const gl = readJson(path.join(dir, 'webgl.json'));
    const names = readJson(path.join(dir, 'window-names.json'));

    assign(lines, 'navigatorData', nav);
    assign(lines, 'screenData', screen);
    assign(lines, 'windowMetrics', win);
    if (cs) {
        assign(lines, 'computedStyle', cs.values);
        assign(lines, 'computedStyleNames', cs.names);
        assign(lines, 'computedStyleOrder', cs.order);
    }
    if (plugins) lines.push(`lokiVm.memory.PluginArray.temp = ${JSON.stringify(plugins)};`);
    assign(lines, 'performanceMemory', mem);
    assign(lines, 'webglData', gl);
    if (names) assign(lines, 'browserWindowNames', names);
    const wdesc = readJson(path.join(dir, 'window-descriptors.json'));
    if (wdesc) assign(lines, 'windowDescriptors', wdesc);
    const parity = readJson(path.join(dir, 'proto-arity.json'));
    if (parity) assign(lines, 'protoArity', parity);
    // 加载 profile 意味着"要贴住真实浏览器", 那就把栈整形一并打开
    // (默认关是为了不打扰正在调框架的人, 见 browser/ErrorStack.js)
    lines.push('lokiVm.memory.config.reshapeErrorStack = true;');

    report.profile = {
        name, capturedAt: manifest.capturedAt, chromeVersion: manifest.chromeVersion,
        loaded: [nav && 'navigator', screen && 'screen', win && 'window',
                 cs && 'computed-style', plugins && 'plugins', mem && 'perf-memory',
                 gl && 'webgl', names && 'window-names'].filter(Boolean)
    };
    return manifest;
}

function readTargetManifest(dir) {
    return readJson(path.join(dir, 'target.json')) || readJson(path.join(dir, 'target.example.json')) || {};
}

function loadTarget(name, lines, report, profileName) {
    const dir = path.join(ROOT, 'targets', name);
    if (!fs.existsSync(dir)) throw new Error(`找不到 target "${name}" (targets/${name}/)`);
    const t = readTargetManifest(dir);

    // 「站点 × 浏览器」交叉产物: canvas 指纹取决于站点画了什么 + 浏览器怎么渲染,
    // 既不属于 profile 也不属于 target, 放在两者的交叉点上。
    if (profileName) {
        const derived = readJson(path.join(dir, 'derived', `${profileName}.json`));
        if (derived) {
            assign(lines, 'canvasData', derived.canvas);
            if (derived.webgl) assign(lines, 'webglParams', derived.webgl.getParameter);
            report.derived = { file: `targets/${name}/derived/${profileName}.json`, capturedAt: derived.capturedAt };
        }
    }

    assign(lines, 'locationData', t.location);
    if (t.cookie !== undefined) assign(lines, 'cookie', t.cookie);
    if (t.internalGlobals) assign(lines, 'internalGlobals', t.internalGlobals);
    if (t.memory) {
        for (const [k, v] of Object.entries(t.memory)) assign(lines, k, v);
    }

    // 站点独有的补桩: 放在所有通用桩【之后】, 允许覆盖
    const stubs = (t.stubs || []).map(rel => {
        const p = path.join(dir, rel);
        if (!fs.existsSync(p)) throw new Error(`target "${name}" 引用了不存在的补桩: ${rel}`);
        return fs.readFileSync(p, 'utf8');
    });

    report.target = { name, profile: t.profile || null, stubs: (t.stubs || []).length };
    return { manifest: t, stubs };
}

/**
 * @returns {{prelude: string, postlude: string, report: object}}
 *   prelude  —— 插在 tools 之后、browser 桩之前(桩要读 lokiVm.memory.*)
 *   postlude —— 插在所有桩之后(站点补桩可以覆盖通用行为)
 */
function build(config) {
    const lines = [], report = {};
    let postlude = '';

    // 先解析出 target(可能声明了默认 profile), 但【profile 的赋值必须排在 target 前面】,
    // 这样 target 才能覆盖 profile 的默认值, 而不是反过来被覆盖。
    let targetLoaded = null;
    if (config.target) {
        const dir = path.join(ROOT, 'targets', config.target);
        if (!fs.existsSync(dir)) throw new Error(`找不到 target "${config.target}" (targets/${config.target}/)`);
        targetLoaded = readTargetManifest(dir);
    }
    const profileName = config.profile || (targetLoaded && targetLoaded.profile);
    if (profileName) loadProfile(profileName, lines, report);
    if (config.target) {
        const t = loadTarget(config.target, lines, report, profileName);
        postlude = t.stubs.join('\r\n');
    }

    // 内联覆盖: 排在 target 之后, 所以调用方给的值优先。
    //
    // 为什么需要: location 里的 href/search 是【每次请求都不同】的运行时值
    // (例如带有动态查询参数的页面 URL), 写死在 target.json 里容易过期,
    // 而过期的 location 不会报错 —— 只是悄悄算出一个服务端不认的值。
    // cookie 同理: 会话 cookie 属于运行时状态, 不该沉淀成文件。
    if (config.locationData) {
        assign(lines, 'locationData', Object.assign({}, targetLoaded && targetLoaded.location, config.locationData));
        report.locationOverride = true;
    }
    if (config.cookie !== undefined) {
        assign(lines, 'cookie', config.cookie);
        report.cookieOverride = true;
    }
    // 页面自带的初始 DOM 元素（如动态 <meta> / <script> 标签）属于每次运行的上下文,
    // 和 location 一样属于运行时值, 不能沉淀进 target.json。
    if (config.initialDom) {
        assign(lines, 'initialDom', config.initialDom);
        report.initialDomOverride = true;
    }

    return {
        prelude: lines.length ? ('/* ---- profile/target 注入 ---- */\r\n' + lines.join('\r\n') + '\r\n') : '',
        postlude,
        report
    };
}

module.exports = { build, ROOT };
