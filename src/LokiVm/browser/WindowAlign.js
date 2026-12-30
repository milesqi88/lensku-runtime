/**
 * WindowAlign.js —— 按 profile 把 window 的自有属性对齐到真实浏览器
 * 必须在所有通用桩【之后】、ZFinalize 之前加载。
 *
 * 指纹脚本对 window 的检查有两层, 补环境两层都要过:
 *
 *  ★ 1. 名单与个数
 *       Object.getOwnPropertyNames(window).length / Object.keys(window).length
 *       框架默认只有两百多个, 真实 Chrome 近千个。
 *
 *  ★ 2. 每个属性的【描述符签名】
 *       6 位 = [hasValue, writable, enumerable, configurable, hasGet, hasSet]
 *       环境一致性测试常对全局属性描述符进行签名比对:
 *         SVGFEMorphologyElement / SVGTextElement / parseInt → 52 (110100, data 且不可枚举)
 *         ondragenter / menubar                              → 15 (001111, accessor 且可枚举)
 *       只把名字补上、描述符不对, 这一项照样露馅 —— 而且是静默的。
 *
 * 数据来自 profiles/<name>/window-descriptors.json (tools/capture.js 抓)。
 * 没有 profile 时本文件什么都不做, 保持原有行为。
 */
(function () {
    var D = lokiVm.memory.windowDescriptors;
    if (!D) return;

    function nativeFn(name) {
        var f = function () { };
        try { Object.defineProperty(f, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(f);
        return f;
    }
    function placeholder(e, name) {
        if (e.valueType === 'function') return nativeFn(e.fnName || name);
        if (e.valueType === 'number') return 0;
        if (e.valueType === 'string') return '';
        if (e.valueType === 'boolean') return false;
        if (e.valueType === 'undefined') return undefined;
        return {};
    }

    var added = 0, fixed = 0;
    Object.getOwnPropertyNames(D).forEach(function (name) {
        var e = D[name];
        var cur;
        try { cur = Object.getOwnPropertyDescriptor(window, name); } catch (x) { return; }

        if (cur) {
            // 已存在: 保留框架已经实现好的行为, 只在描述符对不上且可改时修正。
            // (千万别覆盖 document / navigator / location 这些真身 —— 会把环境打烂)
            if (!cur.configurable) return;
            var curSig = ('value' in cur ? 1 : 0) * 32 + (cur.writable ? 1 : 0) * 16 +
                (cur.enumerable ? 1 : 0) * 8 + (cur.configurable ? 1 : 0) * 4 +
                (typeof cur.get === 'function' ? 1 : 0) * 2 + (typeof cur.set === 'function' ? 1 : 0);
            if (curSig === e.sig) return;
            try {
                if ('value' in cur && e.kind === 'data') {
                    Object.defineProperty(window, name, {
                        value: cur.value, writable: e.writable,
                        enumerable: e.enumerable, configurable: e.configurable
                    });
                    fixed++;
                } else if (e.kind === 'accessor') {
                    var held = cur.value !== undefined ? cur.value : (cur.get ? cur.get.call(window) : undefined);
                    Object.defineProperty(window, name, {
                        get: e.hasGet ? nativeFn(name) && function () { return held; } : undefined,
                        set: e.hasSet ? function () { } : undefined,
                        enumerable: e.enumerable, configurable: e.configurable
                    });
                    fixed++;
                }
            } catch (x) { }
            return;
        }

        // 不存在: 按描述符补一个占位, 形态要对
        try {
            if (e.kind === 'accessor') {
                var v = placeholder(e, name);
                Object.defineProperty(window, name, {
                    get: e.hasGet ? function () { return v; } : undefined,
                    set: e.hasSet ? function () { } : undefined,
                    enumerable: e.enumerable, configurable: e.configurable
                });
            } else {
                Object.defineProperty(window, name, {
                    value: placeholder(e, name), writable: e.writable,
                    enumerable: e.enumerable, configurable: e.configurable
                });
            }
            added++;
        } catch (x) { }
    });

    // ★ 反向: profile 里【没有】而当前环境里【有】的名字, 一律登记给 ZFinalize 隐藏。
    //   来源有三类, 都得挡:
    //     · 框架自己造的历史遗留(旧站点适配残留等)
    //     · vm/Node 泄漏进来的(global / process / Buffer)
    //     · 本 realm 有、但目标浏览器这个构建没暴露的(如 SharedArrayBuffer 非跨源隔离时)
    //   数据驱动比手工维护名单可靠 —— 换个浏览器版本会自动跟着变。
    var extra = [];
    Object.getOwnPropertyNames(window).forEach(function (n) {
        if (!Object.prototype.hasOwnProperty.call(D, n)) extra.push(n);
    });
    lokiVm.memory.internalGlobals = (lokiVm.memory.internalGlobals || []).concat(extra);

    lokiVm.memory.windowAlignReport = { added: added, fixed: fixed, hidden: extra.length, total: Object.keys(D).length };
})();
