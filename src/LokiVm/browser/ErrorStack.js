/**
 * ErrorStack.js —— 把 new Error().stack 整形成浏览器里的形状
 *
 * 真实页面里脚本是压成一行的, 所以所有栈帧都指向【同一个文件的第 1 行】,
 * 只有列号不同:
 *     Error
 *         at eval (… <anonymous>:1:62108)
 *         at eval (… <anonymous>:1:62365)
 *
 * 补环境跑在 vm 里, 帧的行号五花八门:
 *     Error
 *     at e (https://example.com/bundle.js:24811:25)
 *     at Object.x.<computed> [as getInfo] (https://example.com/bundle.js:20549:31)
 * 差别有三处: 没有 4 空格缩进、行号互不相同、文件名来自 sourceURL。
 *
 * 实测意义: 部分脚本会解析 stack 的前两帧并用 /:(\d+)/ 对比行号形态。
 * 两帧行号不一致时该项翻面。整形之后当场变对。
 *
 * ⚠️ 默认关闭 —— 它会改变调试时看到的栈, 对正在调框架的人不友好。
 *    加载 profile 时由 loader 自动打开; 也可以手动:
 *      lokiVm.memory.config.reshapeErrorStack = true
 *      lokiVm.memory.stackSource = "https://example.com/app.js"   // 默认取 location.href
 */
(function () {
    if (!lokiVm.memory.config.reshapeErrorStack) return;

    var OE = Error;

    function source() {
        if (lokiVm.memory.stackSource) return lokiVm.memory.stackSource;
        try { if (typeof location !== 'undefined' && location && location.href) return location.href; } catch (e) { }
        return '<anonymous>';
    }

    function reshape(raw) {
        var lines = String(raw == null ? 'Error' : raw).split('\n');
        var head = (lines[0] && lines[0].indexOf('at ') < 0) ? lines[0] : 'Error';
        var out = [head], src = source(), col = 62108;
        for (var i = 1; i < lines.length; i++) {
            // 保留原来的列号做区分, 行号一律压到 1(脚本压成一行的效果)
            var m = /:(\d+):(\d+)\)?\s*$/.exec(lines[i]);
            var c = m ? Number(m[2]) : (col += 257);
            out.push('    at eval (eval at <anonymous> (' + src + ':1:' + c + '), <anonymous>:1:' + c + ')');
        }
        return out.join('\n');
    }

    var Wrapped = function Error(message) {
        var e = new OE(message, arguments.length > 1 ? arguments[1] : undefined);
        try {
            var s = e.stack;
            Object.defineProperty(e, 'stack', { value: reshape(s), writable: true, configurable: true });
        } catch (x) { }
        return e;
    };
    Wrapped.prototype = OE.prototype;
    // 全局 Error 已经换成 Wrapped, prototype.constructor 也要跟着换,
    // 否则 `new Error().constructor === Error` 仍然为 false。
    try {
        Object.defineProperty(Wrapped.prototype, 'constructor', {
            value: Wrapped, writable: true, enumerable: false, configurable: true
        });
    } catch (e) { }
    try { Wrapped.captureStackTrace = OE.captureStackTrace; } catch (e) { }
    try { Wrapped.stackTraceLimit = OE.stackTraceLimit; } catch (e) { }
    try { if (OE.isError) Wrapped.isError = OE.isError; } catch (e) { }
    try { Object.defineProperty(Wrapped, 'name', { value: 'Error', configurable: true }); } catch (e) { }
    try { Object.defineProperty(Wrapped, 'length', { value: 1, configurable: true }); } catch (e) { }
    lokiVm.safefunction(Wrapped);

    try {
        var d = Object.getOwnPropertyDescriptor(window, 'Error');
        if (!d || d.configurable) {
            Object.defineProperty(window, 'Error', {
                value: Wrapped,
                writable: d ? d.writable !== false : true,
                enumerable: d ? d.enumerable === true : false,
                configurable: true
            });
        } else { Error = Wrapped; }
    } catch (e) { try { Error = Wrapped; } catch (e2) { } }
})();
