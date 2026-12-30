/**
 * SecureContextAPIs.js —— 只在安全上下文(https)暴露的那批接口
 *
 * 实测 loki 里全是 undefined，而真实 Chrome 的 https 页面上都有：
 *   caches (CacheStorage) / navigator.serviceWorker (ServiceWorkerContainer) /
 *   navigator.mediaDevices (MediaDevices) / navigator.storage (StorageManager) /
 *   navigator.permissions (Permissions) / IdleDetector / NavigationPreloadManager
 *
 * ★ 为什么需要补齐：现代浏览器在 HTTPS 安全上下文中暴露 caches / serviceWorker / mediaDevices 等接口，
 *   （实测它**读了** Blob/Worker/OffscreenCanvas 各 2~4 次却一个都没构造）。
 *   "能不能起后台线程"这类判断，最自然的探测点就是 ServiceWorker / caches。
 *   少一个都可能让它整段跳过。
 *
 * 各 prototype 的成员名单是从真实浏览器上抓的，不是照 MDN 抄的 ——
 * 名单不对本身就是破绽面（见 Worker.js 里 Blob/OffscreenCanvas 的同类记录）。
 *
 * 行为一律"调得通、返回值形状对"即可：loki 没有真实的缓存/设备/权限，
 * 这些 API 在指纹采集里也只被用来判断存在性与形状。
 */
(function () {
    function ctor(name) {
        var f = new Function('return function ' + name + '(){ throw new TypeError("Illegal constructor"); }')();
        lokiVm.safefunction(f);
        Object.defineProperty(f.prototype, Symbol.toStringTag, { value: name, configurable: true });
        return f;
    }
    function method(proto, name, impl) {
        var f = impl || function () { };
        try { Object.defineProperty(f, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(f);
        Object.defineProperty(proto, name, { value: f, writable: true, enumerable: true, configurable: true });
    }
    function accessor(proto, name, get) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        Object.defineProperty(proto, name, { get: get, enumerable: true, configurable: true });
    }
    function inst(C) { var o = {}; o.__proto__ = C.prototype; return o; }
    function navProp(name, value) {
        var get = function () { return value; };
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        try {
            Object.defineProperty(Navigator.prototype, name, { get: get, enumerable: true, configurable: true });
        } catch (e) { }
    }

    // ---- CacheStorage / caches ----
    // 真实 prototype 自有: delete,has,keys,match,open,constructor
    var CacheStorage = ctor('CacheStorage');
    method(CacheStorage.prototype, 'delete', function _delete() { return Promise.resolve(false); });
    method(CacheStorage.prototype, 'has', function has() { return Promise.resolve(false); });
    method(CacheStorage.prototype, 'keys', function keys() { return Promise.resolve([]); });
    method(CacheStorage.prototype, 'match', function match() { return Promise.resolve(undefined); });
    method(CacheStorage.prototype, 'open', function open() { return Promise.resolve(undefined); });
    var caches = inst(CacheStorage);
    try {
        Object.defineProperty(window, 'caches', { value: caches, writable: false, enumerable: true, configurable: true });
    } catch (e) { }

    // ---- ServiceWorker 家族 ----
    var ServiceWorker = ctor('ServiceWorker');
    var ServiceWorkerRegistration = ctor('ServiceWorkerRegistration');
    var NavigationPreloadManager = ctor('NavigationPreloadManager');
    // 真实 prototype 自有: controller,ready,oncontrollerchange,onmessage,onmessageerror,
    //                     getRegistration,getRegistrations,register,startMessages,constructor
    var ServiceWorkerContainer = ctor('ServiceWorkerContainer');
    accessor(ServiceWorkerContainer.prototype, 'controller', function () { return null; });
    accessor(ServiceWorkerContainer.prototype, 'ready', function () { return new Promise(function () { }); });
    ['oncontrollerchange', 'onmessage', 'onmessageerror'].forEach(function (h) {
        Object.defineProperty(ServiceWorkerContainer.prototype, h, {
            get: function () { return null; }, set: function () { }, enumerable: true, configurable: true
        });
    });
    method(ServiceWorkerContainer.prototype, 'getRegistration', function getRegistration() { return Promise.resolve(undefined); });
    method(ServiceWorkerContainer.prototype, 'getRegistrations', function getRegistrations() { return Promise.resolve([]); });
    method(ServiceWorkerContainer.prototype, 'register', function register() { return Promise.reject(new TypeError('Failed to register a ServiceWorker')); });
    method(ServiceWorkerContainer.prototype, 'startMessages', function startMessages() { });

    // ---- MediaDevices ----
    // 真实 prototype 自有: ondevicechange,enumerateDevices,getSupportedConstraints,
    //                     getUserMedia,getDisplayMedia,setCaptureHandleConfig,constructor
    var MediaDevices = ctor('MediaDevices');
    Object.defineProperty(MediaDevices.prototype, 'ondevicechange', {
        get: function () { return null; }, set: function () { }, enumerable: true, configurable: true
    });
    method(MediaDevices.prototype, 'enumerateDevices', function enumerateDevices() { return Promise.resolve([]); });
    method(MediaDevices.prototype, 'getSupportedConstraints', function getSupportedConstraints() { return {}; });
    method(MediaDevices.prototype, 'getUserMedia', function getUserMedia() { return Promise.reject(new Error('NotAllowedError')); });
    method(MediaDevices.prototype, 'getDisplayMedia', function getDisplayMedia() { return Promise.reject(new Error('NotAllowedError')); });
    method(MediaDevices.prototype, 'setCaptureHandleConfig', function setCaptureHandleConfig() { });

    // ---- StorageManager / Permissions ----
    var StorageManager = ctor('StorageManager');
    method(StorageManager.prototype, 'estimate', function estimate() { return Promise.resolve({ quota: 0, usage: 0 }); });
    method(StorageManager.prototype, 'persist', function persist() { return Promise.resolve(false); });
    method(StorageManager.prototype, 'persisted', function persisted() { return Promise.resolve(false); });
    var Permissions = ctor('Permissions');
    method(Permissions.prototype, 'query', function query() { return Promise.resolve({ state: 'prompt' }); });

    var IdleDetector = ctor('IdleDetector');

    // ---- 挂到 navigator 原型上(实例自有属性必须保持 0 个) ----
    navProp('serviceWorker', inst(ServiceWorkerContainer));
    navProp('mediaDevices', inst(MediaDevices));
    navProp('storage', inst(StorageManager));
    navProp('permissions', inst(Permissions));

    // ---- 导出到全局 ----
    var G = { CacheStorage: CacheStorage, ServiceWorker: ServiceWorker,
              ServiceWorkerContainer: ServiceWorkerContainer,
              ServiceWorkerRegistration: ServiceWorkerRegistration,
              NavigationPreloadManager: NavigationPreloadManager,
              MediaDevices: MediaDevices, StorageManager: StorageManager,
              Permissions: Permissions, IdleDetector: IdleDetector };
    Object.keys(G).forEach(function (n) {
        try {
            Object.defineProperty(window, n, { value: G[n], writable: true, enumerable: false, configurable: true });
        } catch (e) { }
    });
})();
