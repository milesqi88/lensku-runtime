/**
 * SealNames.js —— 给匿名的桩函数补上名字, 再重新做原生伪装
 *
 * ★ 一个系统性的破绽:
 *   框架里大量桩是这么写的
 *       CanvasRenderingContext2D.prototype.fillText = function(text, x, y){};
 *   注意这是【匿名函数】—— `obj.prop = function(){}` 这种写法 JS【不会】推断名字
 *   (只有 `var f = function(){}` 和对象字面量才会)。于是 func.name 是空串,
 *   lokiVm.safefunction 拼出来的就是:
 *
 *       Function.prototype.toString.call(ctx.fillText)
 *         → "function () { [native code] }"        ← 少了名字
 *       真实浏览器:
 *         → "function fillText() { [native code] }"
 *
 *   【真实浏览器里不存在没有名字的原生函数】, 所以这是个确定性的补环境特征。
 *
 * ★ 为什么重要: 浏览器原生函数均具有规范 name，脚本常通过 toString 检查方法名是否缺失，
 *   名字不对就整段跳过 —— toDataURL 根本不会被调用, canvas 字段直接变空,
 *   后面所有字节位移。查起来完全看不出跟"函数名"有关。
 *
 * 做法: 扫一遍 window 上的构造器及其 prototype, 凡是【数据属性】且值是匿名函数的,
 *       把名字补成属性名, 再 safefunction 一次。
 *       只碰数据属性 —— 读 accessor 会触发 getter 的副作用。
 */
(function () {
    var fixed = 0, seen = [];

    function fixOn(obj) {
        if (!obj || seen.indexOf(obj) >= 0) return;
        // 框架自身的对象不碰 —— 它的方法不是浏览器接口, 套原生伪装既没意义又会暴露实现
        if (typeof lokiVm !== 'undefined' && obj === lokiVm) return;
        seen.push(obj);
        var names;
        try { names = Object.getOwnPropertyNames(obj); } catch (e) { return; }
        for (var i = 0; i < names.length; i++) {
            var k = names[i];
            // `prototype` / `constructor` 不能按属性名改:
            //   X.prototype.constructor.name 应该是构造器名(如 "CanvasRenderingContext2D"),
            //   改成 "constructor" 反而造出真实浏览器里不存在的形态;
            //   而 Function.prototype 本身就是个 name==="" 的匿名函数, 一旦被当成匿名桩
            //   改名并 safefunction, 伪装串会沿原型链泄漏给**所有**函数(见 vm_safefunction.js)。
            if (k === 'caller' || k === 'callee' || k === 'arguments'
                || k === 'constructor' || k === 'prototype') continue;
            var d;
            try { d = Object.getOwnPropertyDescriptor(obj, k); } catch (e) { continue; }
            if (!d || !('value' in d)) continue;          // accessor 不碰
            var v = d.value;
            if (typeof v !== 'function' || v.name) continue;
            try {
                Object.defineProperty(v, 'name', { value: k, configurable: true });
                lokiVm.safefunction(v);
                fixed++;
            } catch (e) { }
        }
    }

    var roots;
    try { roots = Object.getOwnPropertyNames(window); } catch (e) { roots = []; }
    for (var i = 0; i < roots.length; i++) {
        var name = roots[i], d;
        try { d = Object.getOwnPropertyDescriptor(window, name); } catch (e) { continue; }
        if (!d || !('value' in d)) continue;              // 同样只看数据属性
        var v = d.value;
        if (!v) continue;
        if (typeof v === 'function') {
            fixOn(v);
            try { if (v.prototype) fixOn(v.prototype); } catch (e) { }
        } else if (typeof v === 'object') {
            fixOn(v);
            try { fixOn(Object.getPrototypeOf(v)); } catch (e) { }
        }
    }
    // 几个不在 window 上、但一定要覆盖的实例
    ['document', 'navigator', 'location', 'screen', 'history'].forEach(function (n) {
        try {
            var o = window[n];
            if (o) { fixOn(o); fixOn(Object.getPrototypeOf(o)); }
        } catch (e) { }
    });

    lokiVm.memory.sealNamesFixed = fixed;
})();
