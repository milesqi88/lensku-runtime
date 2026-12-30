/**
 * Timers.js —— 真正的定时器队列（setTimeout / setInterval / rAF / rIC）
 *
 * ★ 之前是**空实现**：`window.setTimeout = function(){ return 0 }`，回调永远不跑。
 *   代价：目标把任何工作放进延迟回调里，在 loki 里就等于那段代码不存在，
 *   而且**不报错** —— 表现为"跑完了，但少做了一半事"。
 *   许多浏览器脚本依赖 setTimeout / clearTimeout 调度异步任务与回调队列，
 *   loki 侧构造计数恒为 0；排空 Node 自己的事件循环 2 秒也依然是 0，
 *   因为回调压根没被登记。
 *
 * ★ 为什么不直接同步执行（老分支的做法）：自我重排的定时器会无限递归。
 *   这里改成**登记进队列**，由调用方显式排空：
 *
 *       lokiVm.runTimers({ maxTicks: 2000, maxVirtualMs: 10000 })
 *
 *   默认不自动排空，所以不改变现有目标的行为；需要的目标显式调用。
 *
 * 时间语义：按 delay 排序的虚拟时间，与冻结垫片兼容（不依赖真实时钟）。
 */
(function () {
    var seq = 1;
    var queue = [];          // { id, fn, args, time, interval, type }
    var now = 0;             // 虚拟时间(ms)
    var cancelled = {};

    lokiVm.memory.timers = queue;

    function schedule(fn, delay, args, interval, type) {
        if (typeof fn === 'string') {
            var src = fn;
            fn = function () { return eval(src); };
        }
        if (typeof fn !== 'function') return 0;
        var id = seq++;
        queue.push({ id: id, fn: fn, args: args || [], time: now + (Number(delay) || 0),
                     interval: interval ? (Number(delay) || 0) : null, type: type });
        return id;
    }

    function make(name, impl) {
        try { Object.defineProperty(impl, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(impl);
        window[name] = impl;
        return impl;
    }

    make('setTimeout', function setTimeout(fn, delay) {
        return schedule(fn, delay, Array.prototype.slice.call(arguments, 2), false, 'timeout');
    });
    make('setInterval', function setInterval(fn, delay) {
        return schedule(fn, delay, Array.prototype.slice.call(arguments, 2), true, 'interval');
    });
    make('clearTimeout', function clearTimeout(id) { cancelled[id] = 1; });
    make('clearInterval', function clearInterval(id) { cancelled[id] = 1; });
    make('requestAnimationFrame', function requestAnimationFrame(fn) {
        return schedule(fn, 16, [], false, 'raf');          // 约 60fps
    });
    make('cancelAnimationFrame', function cancelAnimationFrame(id) { cancelled[id] = 1; });
    make('requestIdleCallback', function requestIdleCallback(fn) {
        return schedule(fn, 50, [], false, 'idle');
    });
    make('cancelIdleCallback', function cancelIdleCallback(id) { cancelled[id] = 1; });
    make('queueMicrotask', function queueMicrotask(fn) {
        return schedule(fn, 0, [], false, 'micro');
    });

    /**
     * 排空定时器队列。
     * @param {object} [o]
     * @param {number} [o.maxTicks]      最多执行多少个回调(防自我重排导致的死循环)
     * @param {number} [o.maxVirtualMs]  虚拟时间上限, 超过就不再执行
     * @returns {{ran:number, remaining:number, virtualMs:number}}
     */
    lokiVm.runTimers = function runTimers(o) {
        o = o || {};
        var maxTicks = o.maxTicks === undefined ? 5000 : o.maxTicks;
        var maxMs = o.maxVirtualMs === undefined ? 10000 : o.maxVirtualMs;
        var ran = 0;
        while (ran < maxTicks) {
            var best = -1;
            for (var i = 0; i < queue.length; i++) {
                if (cancelled[queue[i].id]) continue;
                if (best < 0 || queue[i].time < queue[best].time) best = i;
            }
            if (best < 0) break;
            var t = queue[best];
            if (t.time > maxMs) break;
            now = t.time;
            if (t.interval !== null) { t.time = now + Math.max(t.interval, 1); }
            else { queue.splice(best, 1); }
            ran++;
            try { lokiVm.invoke(t.fn, window, t.args); }   // 不能用 .apply: 页面会改写它
            catch (e) { /* 与浏览器一致: 单个回调抛错不影响其它 */ }
        }
        var remaining = 0;
        for (var j = 0; j < queue.length; j++) if (!cancelled[queue[j].id]) remaining++;
        return { ran: ran, remaining: remaining, virtualMs: now };
    };
})();
