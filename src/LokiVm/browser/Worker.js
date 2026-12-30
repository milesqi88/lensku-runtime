/**
 * Worker.js —— Blob + URL.createObjectURL + Worker + WorkerGlobalScope/WorkerNavigator
 *              + NavigatorUAData + OffscreenCanvas
 *
 * ★ 为什么必须做这一套：
 *   部分浏览器脚本会通过 Blob URL 创建短生命周期 Web Worker 在后台执行逻辑
 *   **只**碰这 9 个成员, 而且全部在 blob Worker 里 ——
 *
 *     WorkerGlobalScope.self / .navigator
 *     WorkerNavigator.userAgent / .userAgentData / .platform / .languages / .hardwareConcurrency
 *     NavigatorUAData.mobile
 *     OffscreenCanvas.getContext
 *
 *   主线程侧一个 Web API 都没读(HTMLCanvasElement.toDataURL 也没有)。
 *   换句话说: **Worker 里采到的东西就是载荷的主要来源**。
 *   缺了这套桩, WindowAlign 会按 profile 名单把 Worker/Blob/OffscreenCanvas
 *   补成空占位 —— 名字在、方法不在, 脚本一头撞进去。
 *
 * ★ 执行模型：
 *   真实 Worker 是独立 realm + 异步消息。这里在同一 realm 里同步执行 ——
 *   loki 的 setTimeout 本来就是同步的, 与框架其余部分一致。
 *   Worker 代码拿到的 `self` 是一个 WorkerGlobalScope, 上面挂着 WorkerNavigator。
 *
 * ⚠️ 已知偏差(先记下来, 别当成已解决)：
 *   - 同 realm 执行意味着 Worker 里能看到主线程的全局, 真实 Worker 看不到。
 *     真要较真得开第二个 vm context; 目前先保证"跑得通、值对得上"。
 *   - navigator 数据直接取 profile 的主线程值。真实浏览器里 WorkerNavigator
 *     是主线程 navigator 的**子集**(没有 plugins/webdriver 等), 这里只暴露被读到的那几项。
 */

// ---------------------------------------------------------------- NavigatorUAData
var NavigatorUAData = function NavigatorUAData() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(NavigatorUAData);
Object.defineProperties(NavigatorUAData.prototype, {
    [Symbol.toStringTag]: { value: "NavigatorUAData", configurable: true }
});

lokiVm.memory.makeUAData = function () {
    var d = (lokiVm.memory.navigatorData && lokiVm.memory.navigatorData.userAgentData) || lokiVm.memory.uaData || {};
    var o = {};
    o.__proto__ = NavigatorUAData.prototype;
    Object.defineProperty(o, 'brands', {
        get: function brands() { return (d.brands || []).map(function (b) { return { brand: b.brand, version: b.version }; }); },
        enumerable: true, configurable: true
    });
    Object.defineProperty(o, 'mobile', {
        get: function mobile() { return d.mobile === undefined ? false : d.mobile; },
        enumerable: true, configurable: true
    });
    Object.defineProperty(o, 'platform', {
        get: function platform() { return d.platform === undefined ? '' : d.platform; },
        enumerable: true, configurable: true
    });
    return o;
};

// ---------------------------------------------------------------- OffscreenCanvas
var OffscreenCanvasRenderingContext2D = function OffscreenCanvasRenderingContext2D() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(OffscreenCanvasRenderingContext2D);
Object.defineProperties(OffscreenCanvasRenderingContext2D.prototype, {
    [Symbol.toStringTag]: { value: "OffscreenCanvasRenderingContext2D", configurable: true }
});

var OffscreenCanvas = function OffscreenCanvas(width, height) {
    if (!(this instanceof OffscreenCanvas)) {
        throw new TypeError("Failed to construct 'OffscreenCanvas': Please use the 'new' operator.");
    }
    Object.defineProperty(this, '__w__', { value: width | 0, writable: true, configurable: true });
    Object.defineProperty(this, '__h__', { value: height | 0, writable: true, configurable: true });
};lokiVm.safefunction(OffscreenCanvas);

// 真实浏览器的 OffscreenCanvas.prototype 自有属性:
//   width, height, oncontextlost, oncontextrestored, convertToBlob,
//   getContext, transferToImageBitmap, constructor
// 只实现 getContext 会让"接口面"对不上, 这类形状差异实测足以让脚本改走别的分支。
(function () {
    function acc(name, get, set) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        var d = { get: get, enumerable: true, configurable: true };
        if (set) { lokiVm.safefunction(set); d.set = set; }
        Object.defineProperty(OffscreenCanvas.prototype, name, d);
    }
    acc('width',  function () { return this.__w__; }, function (v) { this.__w__ = v | 0; });
    acc('height', function () { return this.__h__; }, function (v) { this.__h__ = v | 0; });
    acc('oncontextlost',     function () { return null; }, function () { });
    acc('oncontextrestored', function () { return null; }, function () { });
})();

OffscreenCanvas.prototype.convertToBlob = function convertToBlob() {
    return Promise.resolve(new Blob([''], { type: 'image/png' }));
};lokiVm.safefunction(OffscreenCanvas.prototype.convertToBlob);

OffscreenCanvas.prototype.transferToImageBitmap = function transferToImageBitmap() {
    return {};
};lokiVm.safefunction(OffscreenCanvas.prototype.transferToImageBitmap);

Object.defineProperties(OffscreenCanvas.prototype, {
    [Symbol.toStringTag]: { value: "OffscreenCanvas", configurable: true }
});

OffscreenCanvas.prototype.getContext = function getContext(type) {
    // 与 HTMLCanvasElement 一样: 不真画, 只保证"调得通、返回值形状对"。
    // 真实像素来自 profile/derived 录到的结果。
    if (String(type) === '2d') {
        var ctx = {};
        ctx.__proto__ = OffscreenCanvasRenderingContext2D.prototype;
        ctx.canvas = this;
        return lokiVm.proxy ? lokiVm.proxy(ctx) : ctx;
    }
    return null;
};lokiVm.safefunction(OffscreenCanvas.prototype.getContext);

// ---------------------------------------------------------------- Blob / URL.createObjectURL
var Blob = function Blob(parts, options) {
    if (!(this instanceof Blob)) {
        throw new TypeError("Failed to construct 'Blob': Please use the 'new' operator.");
    }
    var text = '';
    if (parts && typeof parts.length === 'number') {
        for (var i = 0; i < parts.length; i++) text += String(parts[i]);
    }
    // 源码留着 —— Worker 要靠它执行
    Object.defineProperty(this, '__text__', { value: text, enumerable: false, configurable: true });
    Object.defineProperty(this, '__type__', {
        value: (options && options.type) ? String(options.type).toLowerCase() : '',
        enumerable: false, configurable: true
    });
};lokiVm.safefunction(Blob);

// 真实浏览器的 Blob.prototype 自有属性:
//   size, type, arrayBuffer, slice, stream, text, bytes, constructor
// size/type 是**原型上的 accessor**, 挂在实例上形状就不对了。
(function () {
    function acc(name, get) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        Object.defineProperty(Blob.prototype, name, { get: get, enumerable: true, configurable: true });
    }
    acc('size', function () { return this.__text__ ? this.__text__.length : 0; });
    acc('type', function () { return this.__type__ || ''; });
})();

Blob.prototype.slice = function slice() { return this; };
lokiVm.safefunction(Blob.prototype.slice);
Blob.prototype.text = function text() { return Promise.resolve(this.__text__ || ''); };
lokiVm.safefunction(Blob.prototype.text);
Blob.prototype.arrayBuffer = function arrayBuffer() { return Promise.resolve(new ArrayBuffer(0)); };
lokiVm.safefunction(Blob.prototype.arrayBuffer);
Blob.prototype.bytes = function bytes() { return Promise.resolve(new Uint8Array(0)); };
lokiVm.safefunction(Blob.prototype.bytes);
Blob.prototype.stream = function stream() { return {}; };
lokiVm.safefunction(Blob.prototype.stream);

Object.defineProperties(Blob.prototype, {
    [Symbol.toStringTag]: { value: "Blob", configurable: true }
});

lokiVm.memory.blobURLs = {};
var __blobSeq = 0;

if (typeof URL === 'undefined') {
    var URL = function URL(url) {
        if (!(this instanceof URL)) throw new TypeError("Please use the 'new' operator.");
        this.href = String(url);
    };lokiVm.safefunction(URL);
    Object.defineProperties(URL.prototype, {
        [Symbol.toStringTag]: { value: "URL", configurable: true }
    });
}

URL.createObjectURL = function createObjectURL(obj) {
    // uuid 用固定序列而不是 Math.random: 双引擎逐字节对比要可复现。
    // 真实浏览器给的是随机 uuid, 但 blob url 本身不进指纹(它只是个句柄)。
    var id = 'b' + (++__blobSeq) + '-0000-4000-8000-' + ('00000000' + __blobSeq).slice(-12);
    var origin = (typeof location !== 'undefined' && location.origin && location.origin !== 'null')
        ? location.origin : 'https://localhost';
    var u = 'blob:' + origin + '/' + id;
    lokiVm.memory.blobURLs[u] = obj;
    return u;
};lokiVm.safefunction(URL.createObjectURL);

URL.revokeObjectURL = function revokeObjectURL(u) {
    delete lokiVm.memory.blobURLs[String(u)];
};lokiVm.safefunction(URL.revokeObjectURL);

// ---------------------------------------------------------------- WorkerGlobalScope / WorkerNavigator
var WorkerNavigator = function WorkerNavigator() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(WorkerNavigator);
Object.defineProperties(WorkerNavigator.prototype, {
    [Symbol.toStringTag]: { value: "WorkerNavigator", configurable: true }
});

var WorkerGlobalScope = function WorkerGlobalScope() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(WorkerGlobalScope);
Object.defineProperties(WorkerGlobalScope.prototype, {
    [Symbol.toStringTag]: { value: "WorkerGlobalScope", configurable: true }
});

var DedicatedWorkerGlobalScope = function DedicatedWorkerGlobalScope() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(DedicatedWorkerGlobalScope);
DedicatedWorkerGlobalScope.prototype.__proto__ = WorkerGlobalScope.prototype;
Object.defineProperties(DedicatedWorkerGlobalScope.prototype, {
    [Symbol.toStringTag]: { value: "DedicatedWorkerGlobalScope", configurable: true }
});

// 观测线实测: Worker 里只读这 5 项。多暴露一项就是多一个破绽面, 所以只给这些。
(function () {
    var d = lokiVm.memory.navigatorData || {};
    function guard(name, read) {
        var getter = function () { return read(); };
        try { Object.defineProperty(getter, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(getter);
        Object.defineProperty(WorkerNavigator.prototype, name, {
            get: getter, enumerable: true, configurable: true
        });
    }
    guard('userAgent',           function () { return d.userAgent; });
    guard('platform',            function () { return d.platform; });
    guard('hardwareConcurrency', function () { return d.hardwareConcurrency; });
    guard('languages',           function () { return lokiVm.memory.navigatorLanguages; });
    guard('userAgentData',       function () { return lokiVm.memory.makeUAData(); });
})();

// ---------------------------------------------------------------- Worker
var Worker = function Worker(url, options) {
    if (!(this instanceof Worker)) {
        throw new TypeError("Failed to construct 'Worker': Please use the 'new' operator.");
    }
    var self_ = this;
    var blob = lokiVm.memory.blobURLs[String(url)];
    var code = blob && blob.__text__ ? blob.__text__ : '';

    // Worker 侧的全局
    var wnav = {};
    wnav.__proto__ = WorkerNavigator.prototype;

    var scope = {};
    scope.__proto__ = DedicatedWorkerGlobalScope.prototype;
    scope.navigator = wnav;
    scope.location = (typeof location !== 'undefined') ? location : undefined;
    scope.OffscreenCanvas = OffscreenCanvas;
    scope.onmessage = null;
    scope.self = scope;
    scope.postMessage = function postMessage(data) {
        // Worker -> 主线程。loki 的 setTimeout 是同步执行的, 与框架其余部分保持一致。
        setTimeout(function () {
            var ev = { data: data, target: self_, type: 'message' };
            if (typeof self_.onmessage === 'function') self_.onmessage(ev);
            (self_.__listeners__.message || []).forEach(function (fn) { fn(ev); });
        }, 0);
    };
    lokiVm.safefunction(scope.postMessage);
    scope.close = function close() { };
    lokiVm.safefunction(scope.close);
    scope.addEventListener = function addEventListener(type, fn) {
        if (type === 'message') scope.onmessage = fn;
    };
    lokiVm.safefunction(scope.addEventListener);
    scope.importScripts = function importScripts() { };
    lokiVm.safefunction(scope.importScripts);

    Object.defineProperty(this, '__scope__', { value: scope, enumerable: false, configurable: true });
    Object.defineProperty(this, '__listeners__', { value: {}, enumerable: false, configurable: true });
    // onmessage / onerror 由 Worker.prototype 上的访问器提供

    if (code) {
        try {
            // 把 Worker 源码放进一个以 scope 为 this/self 的函数里执行
            var runner = new Function('self', 'navigator', 'postMessage', 'close', 'addEventListener',
                                      'importScripts', 'OffscreenCanvas', 'location',
                                      '"use strict";\n' + code);
            // 不能用 .call: 页面会改写它
            lokiVm.invoke(runner, scope, [ scope, wnav, scope.postMessage, scope.close, scope.addEventListener,
                        scope.importScripts, OffscreenCanvas, scope.location]);
        } catch (e) {
            // 与真实浏览器一致: Worker 内部异常不会打断主线程
        }
    }
};lokiVm.safefunction(Worker);

Object.defineProperties(Worker.prototype, {
    [Symbol.toStringTag]: { value: "Worker", configurable: true }
});

Worker.prototype.postMessage = function postMessage(data) {
    var scope = this.__scope__;
    if (!scope) return;
    setTimeout(function () {
        var ev = { data: data, target: scope, type: 'message' };
        if (typeof scope.onmessage === 'function') scope.onmessage(ev);
    }, 0);
};lokiVm.safefunction(Worker.prototype.postMessage);

Worker.prototype.terminate = function terminate() { };
lokiVm.safefunction(Worker.prototype.terminate);

// 真实浏览器的 Worker.prototype 自有属性只有:
//   onmessage, postMessage, terminate, constructor, onerror
// addEventListener/removeEventListener 是从 EventTarget.prototype **继承**来的,
// 挂成自有属性形状就不对了。
Worker.prototype.__proto__ = (typeof EventTarget !== 'undefined')
    ? EventTarget.prototype : Object.prototype;

(function () {
    function handler(name) {
        var get = function () { return this['__on_' + name + '__'] || null; };
        var set = function (fn) { this['__on_' + name + '__'] = fn; };
        try { Object.defineProperty(get, 'name', { value: 'get on' + name, configurable: true }); } catch (e) { }
        try { Object.defineProperty(set, 'name', { value: 'set on' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get); lokiVm.safefunction(set);
        Object.defineProperty(Worker.prototype, 'on' + name, {
            get: get, set: set, enumerable: true, configurable: true
        });
    }
    handler('message');
    handler('error');
})();
