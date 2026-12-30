/**
 * NativeShape.js —— 把桩里的「方法」整形成原生方法的形状。
 *
 * 起因: 逐个比对函数的自有属性名单 ——
 *     真实 Chrome  window.open  →  ["length","name"]
 *     loki         window.open  →  ["length","name","arguments","caller","prototype"]
 * 全局统计: 小写开头的方法 1557 个, 其中 1298 个带 .prototype。
 * `typeof f.prototype === 'undefined'` 是一行就能写出来的原生性判据,
 * 比 toString 那套还简单。
 *
 * 这三个属性**删不掉**(实测 prototype 是 w=1 e=0 c=0, arguments/caller 是 w=0 e=0 c=0),
 * 所以只能换一个本来就没有它们的函数:
 *     普通函数   → ["length","name","arguments","caller","prototype"]
 *     简写方法   → ["length","name"]        ← 用这个
 *     箭头函数   → ["length","name"]
 *
 * ★ 身份必须保住: window.open === Window.prototype.open 这类等式在真实浏览器里成立,
 *   所以同一个原函数只造**一个**包装器, 用一张表复用。
 *
 * ★ 只动"带 .prototype 的小写名方法"。真原生方法(Math.max 之类)本来就没有 .prototype,
 *   会被自动跳过 —— 不去碰引擎自己的东西。大写开头的一律当构造器跳过。
 *
 * 必须在 FnArity.js 之后加载: 包装器的 length 从原函数上取, 得等它先修对。
 */
(function () {
    if (lokiVm.memory.config.nativeShape === false) return;

    var gopn = Object.getOwnPropertyNames;
    var gopd = Object.getOwnPropertyDescriptor;
    var dp = Object.defineProperty;
    var invoke = lokiVm.invoke;

    // 原函数 -> 包装器。用两个平行数组而不是 Map: vm 里 Map 可能被站点动过。
    var origs = [], wraps = [];
    function lookup(f) {
        for (var i = 0; i < origs.length; i++) if (origs[i] === f) return wraps[i];
        return null;
    }

    function shape(fn) {
        var hit = lookup(fn);
        if (hit) return hit;
        var nm = '';
        try { nm = fn.name || ''; } catch (e) { }
        // 计算属性名的**简写方法** —— 语法上就没有 prototype/arguments/caller
        var holder = {};
        holder[nm] = function () { return invoke(fn, this, arguments); };
        var w = holder[nm];
        // 上面那句在有些实现里仍是普通函数赋值, 用真正的简写语法再兜一层
        var holder2 = { [nm](...args) { return invoke(fn, this, args); } };
        if (gopn(holder2[nm]).length < gopn(w).length) w = holder2[nm];
        try { dp(w, 'name', { value: nm, writable: false, enumerable: false, configurable: true }); } catch (e) { }
        try { dp(w, 'length', { value: fn.length, writable: false, enumerable: false, configurable: true }); } catch (e) { }
        lokiVm.safefunction(w);
        origs.push(fn); wraps.push(w);
        return w;
    }

    var replaced = 0, skipped = 0;
    function walk(obj, label) {
        if (!obj) return;
        var ns; try { ns = gopn(obj); } catch (e) { return; }
        for (var i = 0; i < ns.length; i++) {
            var n = ns[i];
            if (n === 'constructor') continue;
            if (/^[A-Z]/.test(n)) continue;                 // 构造器: 该有 prototype
            var d; try { d = gopd(obj, n); } catch (e) { continue; }
            if (!d || typeof d.value !== 'function' || !d.configurable) continue;
            var f = d.value;
            var hasProto; try { hasProto = f.prototype !== undefined; } catch (e) { continue; }
            if (!hasProto) { skipped++; continue; }          // 已经是原生形状
            try {
                dp(obj, n, { value: shape(f), writable: d.writable, enumerable: d.enumerable, configurable: true });
                replaced++;
            } catch (e) { }
        }
    }

    walk(window, 'window');
    var top; try { top = gopn(window); } catch (e) { top = []; }
    for (var i = 0; i < top.length; i++) {
        var nm = top[i];
        if (!/^[A-Z]/.test(nm)) continue;
        var v; try { v = window[nm]; } catch (e) { continue; }
        if (typeof v === 'function' && v.prototype) walk(v.prototype, nm);
    }
    // window 自己的原型链
    var p = Object.getPrototypeOf(window);
    while (p && p !== Object.prototype) { walk(p, 'proto'); p = Object.getPrototypeOf(p); }
    walk(document, 'document');

    lokiVm.memory.nativeShapeReport = { 已整形: replaced, 本来就干净: skipped };
})();
