/**
 * MutationObserver.js
 *
 * ★ 为什么必须真的实现，而不是留给 WindowAlign 补占位：
 *   WindowAlign 会按 profile 的 window 名单，把缺失的构造器补成一个**空的**原生样函数。
 *   于是 `typeof MutationObserver === 'function'` 成立、`new MutationObserver(cb)` 也不报错，
 *   但拿到的实例上什么方法都没有 —— 脚本紧接着调 `.observe(...)` 就是
 *   `TypeError: xxx is not a function`。
 *
 *   补了名单反而比没补更糟：没有这个全局时，脚本会走「不支持」的降级分支；
 *   仅有占位构造器而缺少原型方法会导致运行时报错。脚本常在检测存在性后直接调用 observe/disconnect，
 *   `new MutationObserver(cb).observe(...)`，整个 VM 直接中断。
 *
 *   同一类隐患还有 PerformanceObserver / ResizeObserver / IntersectionObserver /
 *   ReportingObserver —— 都被 WindowAlign 补成了空构造器。谁被真的调用了，就补谁。
 *
 * 行为：loki 的 DOM 是静态的，不会发生真实变更，所以回调永远不触发、
 *      takeRecords() 恒为空数组。这与「页面在这段时间里没有 DOM 变化」是同一个可观测状态。
 */

var MutationObserver = function MutationObserver(callback) {
    if (!(this instanceof MutationObserver)) {
        throw new TypeError("Failed to construct 'MutationObserver': Please use the 'new' operator.");
    }
    if (typeof callback !== 'function') {
        throw new TypeError("Failed to construct 'MutationObserver': parameter 1 is not of type 'Function'.");
    }
    this.__callback__ = callback;
    this.__records__ = [];
};lokiVm.safefunction(MutationObserver);

Object.defineProperties(MutationObserver.prototype, {
    [Symbol.toStringTag]: {
        value: "MutationObserver",
        configurable: true
    }
});

MutationObserver.prototype.observe = function observe(target, options) {
    if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'observe' on 'MutationObserver': 1 argument required, but only 0 present.");
    }
    return undefined;
};lokiVm.safefunction(MutationObserver.prototype.observe);

MutationObserver.prototype.disconnect = function disconnect() {
    return undefined;
};lokiVm.safefunction(MutationObserver.prototype.disconnect);

MutationObserver.prototype.takeRecords = function takeRecords() {
    return [];
};lokiVm.safefunction(MutationObserver.prototype.takeRecords);

var MutationRecord = function MutationRecord() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(MutationRecord);

Object.defineProperties(MutationRecord.prototype, {
    [Symbol.toStringTag]: {
        value: "MutationRecord",
        configurable: true
    }
});
