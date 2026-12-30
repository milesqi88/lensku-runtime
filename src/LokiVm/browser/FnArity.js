/**
 * FnArity.js —— 按 profile 抓到的真实值修正 window 上各函数的 `length`(形参个数)。
 *
 * 起因: 逐个比对 window 上的常用函数, 15 个里 9 个的 length 不对 ——
 *   setTimeout 2(浏览器 1)、setInterval 2(1)、clearTimeout 1(0)、alert 1(0)、
 *   getComputedStyle 2(1)、fetch 0(1)、atob 0(1)、btoa 0(1)、postMessage 0(1)。
 * 桩是按"参数写几个就是几个"随手写的, 跟真实浏览器的 IDL 定义无关。
 * `fn.length` 是 Web IDL 函数形状的直接可观测属性，环境检测脚本常会校验 setTimeout/open/prompt
 * 等全局函数的 length 与 toString 原生形态。
 *
 * 数据来自 profile 的 window-descriptors.json 里的 fnLength
 * (由浏览器 profile 采集提供)。无数据时保持原值，不做猜测。
 *
 * 必须排在 WindowAlign 之后: 它会补齐缺失的名字, 补出来的也要一起修。
 */
(function () {
    var D = lokiVm.memory.windowDescriptors;
    if (!D) return;
    var fixed = [], missing = [];
    for (var n in D) {
        if (!Object.prototype.hasOwnProperty.call(D, n)) continue;
        var want = D[n] && D[n].fnLength;
        if (typeof want !== 'number') continue;
        var f; try { f = window[n]; } catch (e) { continue; }
        if (typeof f !== 'function') continue;
        var have; try { have = f.length; } catch (e) { continue; }
        if (have === want) continue;
        try {
            Object.defineProperty(f, 'length',
                { value: want, writable: false, enumerable: false, configurable: true });
            fixed.push(n + ':' + have + '->' + want);
        } catch (e) { missing.push(n); }
    }
    // ---- 原型上的方法 ----
    // window 自有那批之外, XMLHttpRequest.prototype.open / IDBFactory.prototype.open
    // 这些也全是错的。数据来自 profile 的 proto-arity.json。
    var P = lokiVm.memory.protoArity;
    var protoFixed = 0, protoMissing = [];
    if (P) {
        for (var iface in P) {
            if (!Object.prototype.hasOwnProperty.call(P, iface)) continue;
            var obj;
            if (iface === '__document__') obj = (typeof document !== 'undefined') ? document : null;
            else { try { obj = window[iface] && window[iface].prototype; } catch (e) { obj = null; } }
            if (!obj) continue;
            var ms = P[iface];
            for (var mn in ms) {
                if (!Object.prototype.hasOwnProperty.call(ms, mn)) continue;
                var fn; try { fn = obj[mn]; } catch (e) { continue; }
                if (typeof fn !== 'function') { protoMissing.push(iface + '.' + mn); continue; }
                try {
                    if (fn.length === ms[mn]) continue;
                    Object.defineProperty(fn, 'length',
                        { value: ms[mn], writable: false, enumerable: false, configurable: true });
                    protoFixed++;
                } catch (e) { }
            }
        }
    }
    lokiVm.memory.fnArityReport = { 已修正: fixed.length, 改不动: missing.length,
                                    原型上已修正: protoFixed, 原型上缺失的方法: protoMissing.length,
                                    缺失明细: protoMissing.slice(0, 60), 明细: fixed };
})();
