/**
 * ZFinalize.js —— 收口层, 必须【最后】加载(在 Document.js 之后)。
 *
 * 做两件事:
 *
 *  ★ 1. 窗口拓扑
 *       真实的顶层页面里 window === self === parent === top === frames 全等,
 *       frames.length === 0, opener === null。
 *       补环境里这几个常常是各自独立的对象(之前 window.parent 就是个 `{}`),
 *       指纹脚本有专门一项在比这几个 `!==`, 一比就翻面。
 *
 *  ★ 2. 把框架自身泄漏到全局的内部实例变量藏起来
 *       框架用 `var cSSStyleDeclaration = ...` 这类写法在 vm 顶层建实例,
 *       它们全都变成 window 的【自有属性】。而指纹脚本会比对
 *       Object.getOwnPropertyNames(window).length / Object.keys(window).length,
 *       凭空多出几十个 window 上不该有的名字 —— 直接暴露补环境。
 *
 *       ⚠️ 原来这里的说法是"vm 顶层的 `var` 声明产生的是【不可配置】属性, delete 不掉,
 *          所以只能做枚举过滤"。**这个前提是错的** —— 实测 37 个泄漏全部 configurable。
 *          于是原来只改写了 Object.getOwnPropertyNames/keys/entries/values,
 *          而 `for (var k in window)` 直接走对象内部的 [[OwnPropertyKeys]] 机制:
 *              浏览器 for...in = 243 个
 *              loki   for...in = 280 个 ← 多 37 个框架内部符号
 *          泄漏的名字里包括 lokiVm、Buffer(Node 宿主注入) 及各类桩中间变量、
 *          __loki_href、__blobSeq、__attrsOf、WorkerGlobalScope …
 *          而且那张手写名单已经过期, 后加的桩没往里补。
 *
 *       现在改成: 把它们**真正设成不可枚举**(configurable 的都能改)。
 *       这样 for...in / Object.keys / 展开运算符 / JSON.stringify 全都自然干净,
 *       不依赖任何改写。实测改完 for...in 正好 243, 与浏览器一致。
 *       名单也改成**动态推导** —— "window 自有、可枚举、但 profile 抓到的真实浏览器
 *       名单里没有"的一律隐藏, 不再靠手写维护。
 *       (getOwnPropertyNames 会列出不可枚举属性, 所以那一层过滤还得留着。)
 *
 *       用 lokiVm.memory.config.hideInternals = false 可以整体关掉。
 */

(function () {
    // 先截存, 后面动态推导要用(下面会改写 Object.getOwnPropertyNames)
    var _gopn0 = Object.getOwnPropertyNames;
    var _gopd0 = Object.getOwnPropertyDescriptor;

    /* ---------------- 1. 窗口拓扑 ---------------- */
    try {
        window.self = window;
        window.top = window;
        window.parent = window;
        window.frames = window;
        window.length = 0;
        window.opener = null;
    } catch (e) { }

    /* ---------------- 2. 隐藏内部全局 ---------------- */
    if (lokiVm.memory.config.hideInternals === false) return;

    // 框架自己造出来、但真实浏览器 window 上【没有】的名字。
    // 新增桩文件如果又引入了顶层 var 实例, 记得往这里补一条。
    lokiVm.memory.internalGlobals = (lokiVm.memory.internalGlobals || []).concat([
        // 框架本体
        'lokiVm', 'fs',
        // 各桩文件的小写实例 / 中间变量
        'cSSStyleDeclaration', 'element', 'selection', 'htmlCollection',
        'iNetworkInformation', 'iDBFactory', 'performanceTiming', 'performanceEntry',
        'pluginArray', 'mimeTypeArray', 'tmp_length', 'head',
        // 真实浏览器全局里没有的构造器/内部类型
        'WindowProperties', 'MemoryInfo',
        // canvas / webgl 桩的中间变量
        'canvas', 'ctx', 'wrc', 'wdri', 'WebGLDebugRendererInfo',
        // audio 桩的中间变量
        'oncomplete', 'createOscillator', 'createDynamicsCompressor', 'destination',
        'startRendering', 'oscillatorNode', 'dynamicsCompressorNode', 'audioBuffer',
        'offlineAudioCompletionEvent',
        // 其它历史遗留
        'B', 'pr', 'pluginTemp', 'plugin_', 'mimeType_', 'nk', 'sk', 'wk', 'nf'
    ]);

    // 实时读取而不是快照 —— 站点补桩在本层之后加载, 它们也可以往
    // lokiVm.memory.internalGlobals 里追加自己要隐藏的名字。
    function isHidden(n) {
        return lokiVm.memory.internalGlobals.indexOf(n) >= 0;
    }
    /* ---- 2a. 动态推导: profile 名单之外的自有可枚举属性一律隐藏 ---- */
    // 手写名单必然过期(实测漏了 __attrsOf / __blobSeq / __loki_href / meta_str / Buffer …),
    // 所以以"真实浏览器有没有这个名字"为准。
    var real = { __proto__: null };
    (function () {
        var D = lokiVm.memory.windowDescriptors;
        if (D) { for (var n in D) if (Object.prototype.hasOwnProperty.call(D, n)) real[n] = 1; }
    })();
    var discovered = [];
    if (Object.keys(real).length) {
        var raw = _gopn0(window);
        for (var i = 0; i < raw.length; i++) {
            var nm = raw[i];
            if (real[nm]) continue;                       // 真实浏览器也有 —— 不动
            var d; try { d = _gopd0(window, nm); } catch (e) { continue; }
            if (!d || !d.enumerable || !d.configurable) continue;
            try {
                if ('value' in d) Object.defineProperty(window, nm,
                    { value: d.value, writable: d.writable, enumerable: false, configurable: true });
                else Object.defineProperty(window, nm,
                    { get: d.get, set: d.set, enumerable: false, configurable: true });
                discovered.push(nm);
            } catch (e) { }
        }
        lokiVm.memory.internalGlobals = lokiVm.memory.internalGlobals.concat(
            discovered.filter(function (n) { return lokiVm.memory.internalGlobals.indexOf(n) < 0; }));
    }
    lokiVm.memory.zfinalizeReport = { 动态隐藏: discovered.length, 名单总数: lokiVm.memory.internalGlobals.length };

    var hidden = { __proto__: null };
    lokiVm.memory.internalGlobals.forEach(function (n) { hidden[n] = 1; });

    // ★ 只【隐藏】不【删除】。
    //   早先这里会把可配置的多余全局真删掉(图个干净), 结果踩了个坑:
    //   使用方通过 vm 沙箱注入的变量(比如 seed/ts)也在"profile 名单之外",
    //   于是被一并删掉 —— 目标代码跑到一半报 "xxx is not defined"。
    //   隐藏枚举已足以保持 window 属性名单与真实浏览器一致（getOwnPropertyNames/keys/for..in），
    //   而删除会真的改变程序行为。不值得。

    var _gopn = Object.getOwnPropertyNames;
    var _keys = Object.keys;
    var _entries = Object.entries;
    var _values = Object.values;

    function filter(o, arr, pick) {
        if (o !== window) return arr;
        return arr.filter(function (x) { return !isHidden(pick ? pick(x) : x); });
    }

    Object.getOwnPropertyNames = function getOwnPropertyNames(o) {
        return filter(o, _gopn(o));
    }; lokiVm.safefunction(Object.getOwnPropertyNames);

    Object.keys = function keys(o) {
        return filter(o, _keys(o));
    }; lokiVm.safefunction(Object.keys);

    if (_entries) {
        Object.entries = function entries(o) {
            return filter(o, _entries(o), function (kv) { return kv[0]; });
        }; lokiVm.safefunction(Object.entries);
    }
    if (_values) {
        Object.values = function values(o) {
            if (o !== window) return _values(o);
            return Object.keys(o).map(function (k) { return o[k]; });
        }; lokiVm.safefunction(Object.values);
    }
})();
