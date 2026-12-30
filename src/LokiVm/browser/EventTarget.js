/**
 * EventTarget.js
 *
 * ★ 原实现有三处硬伤(都是"不报错但行为错"):
 *   1. 监听器存在 `lokiVm.memory.listeners[type]` —— **只按事件类型分, 不分对象**。
 *      a.addEventListener('load',f) 和 b.addEventListener('load',g) 会互相串。
 *   2. dispatchEvent 里写的是 `event_[type]`, 而 `type` 是个**未声明的变量**,
 *      一调用就 ReferenceError。
 *   3. 旧版 addEventListener 仅有调试日志，且 removeEventListener 是空的。
 *
 * 现在: 监听器挂在目标对象自己身上(不可枚举的 Symbol, 枚举/JSON 都看不见),
 * dispatchEvent 同时触发 addEventListener 注册的和 `on<type>` 属性上的处理函数。
 * 没有 DOM 树, 所以不做捕获/冒泡 —— 只在目标自身派发。
 */

var EventTarget = function EventTarget(){
    // 可以被 new
};lokiVm.safefunction(EventTarget);
Object.defineProperties(EventTarget.prototype,{
    [Symbol.toStringTag]: {
        value: "EventTarget",
        configurable:true
    }
})

lokiVm.memory.listenerKey = Symbol('listeners');
// 兼容老代码: 还有地方读 lokiVm.memory.listeners
lokiVm.memory.listeners = lokiVm.memory.listeners || {};

lokiVm.memory.eventListeners = function(target, create){
    var K = lokiVm.memory.listenerKey;
    var m = target[K];
    if (!m && create) {
        m = Object.create(null);
        Object.defineProperty(target, K, { value: m, enumerable: false, configurable: true });
    }
    return m;
};

EventTarget.prototype.addEventListener = function addEventListener(type, callback){
    if (typeof callback !== 'function' && (!callback || typeof callback.handleEvent !== 'function')) return undefined;
    var t = String(type);
    var m = lokiVm.memory.eventListeners(this, true);
    var arr = m[t] || (m[t] = []);
    for (var i = 0; i < arr.length; i++) if (arr[i] === callback) return undefined;   // 重复注册只算一次
    arr.push(callback);
    (lokiVm.memory.listeners[t] = lokiVm.memory.listeners[t] || []).push(callback);
    return undefined;
};lokiVm.safefunction(EventTarget.prototype.addEventListener);

EventTarget.prototype.removeEventListener = function removeEventListener(type, callback){
    var m = lokiVm.memory.eventListeners(this, false);
    if (!m) return undefined;
    var arr = m[String(type)];
    if (!arr) return undefined;
    for (var i = 0; i < arr.length; i++) if (arr[i] === callback) { arr.splice(i, 1); break; }
    return undefined;
};lokiVm.safefunction(EventTarget.prototype.removeEventListener);

EventTarget.prototype.dispatchEvent = function dispatchEvent(event_){
    if (!event_ || event_.type === undefined) {
        throw new TypeError("Failed to execute 'dispatchEvent' on 'EventTarget': parameter 1 is not of type 'Event'.");
    }
    var t = String(event_.type);
    try { event_.target = this; event_.currentTarget = this; event_.eventPhase = 2; } catch(e){}
    // on<type> 属性上的处理函数
    var on = this['on' + t];
    // 不能用 .call/.apply: 页面会改写 Function.prototype 上那两个
    if (typeof on === 'function') { try { lokiVm.invoke(on, this, [event_]); } catch(e){} }
    var m = lokiVm.memory.eventListeners(this, false);
    var arr = m && m[t];
    if (arr) {
        var copy = arr.slice();   // 回调里可能再增删, 先快照
        for (var i = 0; i < copy.length; i++) {
            try {
                if (typeof copy[i] === 'function') lokiVm.invoke(copy[i], this, [event_]);
                else lokiVm.invoke(copy[i].handleEvent, copy[i], [event_]);
            } catch(e){}
        }
    }
    return !event_.defaultPrevented;
}; lokiVm.safefunction(EventTarget.prototype.dispatchEvent);

/** 框架内部用: 造一个最小事件对象并派发(异步 API 的回调都走它) */
lokiVm.memory.fireEvent = function(target, type, extra){
    var ev = { type: String(type), bubbles: false, cancelable: false, composed: false,
               defaultPrevented: false, eventPhase: 0, isTrusted: true,
               target: target, currentTarget: target, srcElement: target,
               timeStamp: (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0 };
    if (extra) for (var k in extra) ev[k] = extra[k];
    try { ev.__proto__ = (typeof Event !== 'undefined' && Event.prototype) ? Event.prototype : Object.prototype; } catch(e){}
    try { return target.dispatchEvent(ev); } catch(e){ return true; }
};

EventTarget = lokiVm.proxy(EventTarget);
