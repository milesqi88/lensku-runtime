/**
 * IDBFactory.js —— 可用的内存版 IndexedDB
 *
 * ★ 原实现仅返回空对象，不会触发异步事件回调 ——
 *   返回一个**没有 onsuccess、没有 result、永远不回调**的空对象。
 *   当页面脚本调用 indexedDB.open 时，若不异步触发回调，挂在 onsuccess 上的
 *   后续采集代码一行都不会跑, 流程就此断掉(不报错, 所以之前一直没被发现)。
 *
 * 这里做成真的: 数据存在 lokiVm.memory.idb 里, 事件通过 Timers.js 的虚拟队列
 * 异步投递(所以必须 lokiVm.runTimers 才会推进 —— 与真实浏览器的异步语义一致)。
 * 实现了 open/deleteDatabase/databases、IDBDatabase、IDBTransaction、
 * IDBObjectStore、IDBIndex、IDBRequest/IDBOpenDBRequest/IDBCursor。
 */
(function () {
    var store = lokiVm.memory.idb = lokiVm.memory.idb || {};   // name -> {version, stores:{}}

    function iface(name, ctorBody) {
        var C = ctorBody || function () { throw new TypeError("Illegal constructor"); };
        try { Object.defineProperty(C, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(C);
        Object.defineProperty(C.prototype, Symbol.toStringTag, { value: name, configurable: true });
        return C;
    }
    function meth(proto, name, fn) {
        try { Object.defineProperty(fn, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(fn);
        Object.defineProperty(proto, name, { value: fn, writable: true, enumerable: true, configurable: true });
    }
    // ★ 延迟不能是 0。真实浏览器里 indexedDB 要落盘, open→onsuccess 有实打实的毫秒级延迟,
    //   回调落在当前这一轮采集**之后**。而虚拟定时器队列会把 0ms 的回调立刻抽干,
    //   于是 onupgradeneeded/onsuccess 在第 1 轮里就跑了 —— 实测浏览器第 1 轮不执行
    //   createObjectStore 处理器可按与真实浏览器一致的微任务顺序执行。
    //   默认取 2ms —— 实测值: 真实 Chrome 里 open→onupgradeneeded 1.3ms、→onsuccess 1.6ms
    //   (库已存在时 0.1ms)。取值走 lokiVm.memory.config.idbDelay。
    function later(fn) {
        var d = lokiVm.memory.config.idbDelay;
        if (typeof d !== 'number') d = 2;
        if (typeof setTimeout === 'function') setTimeout(fn, d);
        else fn();
    }
    function strList(arr) {
        var l = {}; l.__proto__ = DOMStringListProto;
        for (var i = 0; i < arr.length; i++) l[i] = arr[i];
        Object.defineProperty(l, 'length', { value: arr.length, enumerable: true, configurable: true });
        l.__arr__ = arr;
        return l;
    }

    var DOMStringList = iface('DOMStringList');
    var DOMStringListProto = DOMStringList.prototype;
    meth(DOMStringListProto, 'item', function item(i) { return this.__arr__[i] === undefined ? null : this.__arr__[i]; });
    meth(DOMStringListProto, 'contains', function contains(s) { return this.__arr__.indexOf(String(s)) >= 0; });

    var IDBRequest = iface('IDBRequest');
    IDBRequest.prototype.__proto__ = EventTarget.prototype;
    var IDBOpenDBRequest = iface('IDBOpenDBRequest');
    IDBOpenDBRequest.prototype.__proto__ = IDBRequest.prototype;
    var IDBDatabase = iface('IDBDatabase');
    IDBDatabase.prototype.__proto__ = EventTarget.prototype;
    var IDBTransaction = iface('IDBTransaction');
    IDBTransaction.prototype.__proto__ = EventTarget.prototype;
    var IDBObjectStore = iface('IDBObjectStore');
    var IDBIndex = iface('IDBIndex');
    var IDBCursor = iface('IDBCursor');
    var IDBKeyRange = iface('IDBKeyRange');
    var IDBVersionChangeEvent = iface('IDBVersionChangeEvent');

    function newRequest(proto, source, tx) {
        var r = {}; r.__proto__ = proto;
        r.result = undefined; r.error = null; r.source = source || null;
        r.transaction = tx || null; r.readyState = 'pending';
        r.onsuccess = null; r.onerror = null;
        if (proto === IDBOpenDBRequest.prototype) { r.onupgradeneeded = null; r.onblocked = null; }
        return r;
    }
    function succeed(req, value, extra) {
        req.result = value; req.readyState = 'done';
        lokiVm.memory.fireEvent(req, 'success', extra);
    }

    // ---- IDBObjectStore ----
    function makeStore(db, tx, name, rec) {
        var os = {}; os.__proto__ = IDBObjectStore.prototype;
        os.name = name; os.keyPath = rec.keyPath; os.autoIncrement = !!rec.autoIncrement;
        os.transaction = tx; os.__rec__ = rec; os.__db__ = db;
        Object.defineProperty(os, 'indexNames', { get: function () { return strList(Object.keys(rec.indexes)); },
            enumerable: true, configurable: true });
        return os;
    }
    function keyOf(rec, value, explicit) {
        if (explicit !== undefined) return explicit;
        if (rec.keyPath) {
            var parts = String(rec.keyPath).split('.'), v = value;
            for (var i = 0; i < parts.length && v != null; i++) v = v[parts[i]];
            if (v !== undefined) return v;
        }
        if (rec.autoIncrement) return rec.nextKey++;
        return undefined;
    }
    function req1(os, fn) {
        var r = newRequest(IDBRequest.prototype, os, os.transaction);
        later(function () { try { succeed(r, fn()); } catch (e) { r.error = e; r.readyState = 'done'; lokiVm.memory.fireEvent(r, 'error'); } });
        return r;
    }
    meth(IDBObjectStore.prototype, 'put', function put(value, key) {
        var os = this; return req1(os, function () {
            var k = keyOf(os.__rec__, value, key);
            os.__rec__.data[String(k)] = value; return k;
        });
    });
    meth(IDBObjectStore.prototype, 'add', function add(value, key) { return this.put(value, key); });
    meth(IDBObjectStore.prototype, 'get', function get(key) {
        var os = this; return req1(os, function () { return os.__rec__.data[String(key)]; });
    });
    meth(IDBObjectStore.prototype, 'getAll', function getAll() {
        var os = this; return req1(os, function () {
            var d = os.__rec__.data, out = []; for (var k in d) out.push(d[k]); return out;
        });
    });
    meth(IDBObjectStore.prototype, 'getAllKeys', function getAllKeys() {
        var os = this; return req1(os, function () { return Object.keys(os.__rec__.data); });
    });
    meth(IDBObjectStore.prototype, 'delete', function _delete(key) {
        var os = this; return req1(os, function () { delete os.__rec__.data[String(key)]; return undefined; });
    });
    meth(IDBObjectStore.prototype, 'clear', function clear() {
        var os = this; return req1(os, function () { os.__rec__.data = {}; return undefined; });
    });
    meth(IDBObjectStore.prototype, 'count', function count() {
        var os = this; return req1(os, function () { return Object.keys(os.__rec__.data).length; });
    });
    meth(IDBObjectStore.prototype, 'createIndex', function createIndex(name, keyPath, opts) {
        this.__rec__.indexes[name] = { keyPath: keyPath, unique: !!(opts && opts.unique) };
        var ix = {}; ix.__proto__ = IDBIndex.prototype;
        ix.name = name; ix.keyPath = keyPath; ix.objectStore = this; ix.unique = !!(opts && opts.unique);
        return ix;
    });
    meth(IDBObjectStore.prototype, 'index', function index(name) {
        var rec = this.__rec__.indexes[name];
        if (!rec) throw new Error("NotFoundError");
        var ix = {}; ix.__proto__ = IDBIndex.prototype;
        ix.name = name; ix.keyPath = rec.keyPath; ix.objectStore = this; ix.unique = rec.unique;
        return ix;
    });
    meth(IDBObjectStore.prototype, 'deleteIndex', function deleteIndex(name) { delete this.__rec__.indexes[name]; });
    meth(IDBObjectStore.prototype, 'openCursor', function openCursor() {
        var os = this; return req1(os, function () { return null; });   // 空库时真实浏览器也是 null
    });

    // ---- IDBTransaction ----
    function makeTx(db, names, mode) {
        var tx = {}; tx.__proto__ = IDBTransaction.prototype;
        tx.db = db; tx.mode = mode || 'readonly'; tx.error = null;
        tx.objectStoreNames = strList([].concat(names));
        tx.oncomplete = null; tx.onerror = null; tx.onabort = null;
        later(function () { lokiVm.memory.fireEvent(tx, 'complete'); });
        return tx;
    }
    meth(IDBTransaction.prototype, 'objectStore', function objectStore(name) {
        var rec = this.db.__rec__.stores[name];
        if (!rec) throw new Error("NotFoundError: One of the specified object stores was not found.");
        return makeStore(this.db, this, name, rec);
    });
    meth(IDBTransaction.prototype, 'abort', function abort() { lokiVm.memory.fireEvent(this, 'abort'); });
    meth(IDBTransaction.prototype, 'commit', function commit() { return undefined; });

    // ---- IDBDatabase ----
    function makeDb(name, rec) {
        var db = {}; db.__proto__ = IDBDatabase.prototype;
        db.name = name; db.__rec__ = rec;
        db.onabort = null; db.onclose = null; db.onerror = null; db.onversionchange = null;
        Object.defineProperty(db, 'version', { get: function () { return rec.version; }, enumerable: true, configurable: true });
        Object.defineProperty(db, 'objectStoreNames', { get: function () { return strList(Object.keys(rec.stores)); },
            enumerable: true, configurable: true });
        return db;
    }
    meth(IDBDatabase.prototype, 'createObjectStore', function createObjectStore(name, opts) {
        var rec = { keyPath: (opts && opts.keyPath) || null, autoIncrement: !!(opts && opts.autoIncrement),
                    data: {}, indexes: {}, nextKey: 1 };
        this.__rec__.stores[name] = rec;
        return makeStore(this, null, name, rec);
    });
    meth(IDBDatabase.prototype, 'deleteObjectStore', function deleteObjectStore(name) { delete this.__rec__.stores[name]; });
    meth(IDBDatabase.prototype, 'transaction', function transaction(names, mode) { return makeTx(this, names, mode); });
    meth(IDBDatabase.prototype, 'close', function close() { return undefined; });

    // ---- IDBFactory ----
    var IDBFactory = iface('IDBFactory');
    meth(IDBFactory.prototype, 'open', function open(name, version) {
        var nm = String(name);
        var req = newRequest(IDBOpenDBRequest.prototype, null, null);
        later(function () {
            var rec = store[nm];
            var isNew = !rec;
            if (isNew) rec = store[nm] = { version: 0, stores: {} };
            var oldV = rec.version;
            var newV = (version === undefined) ? (oldV || 1) : (Number(version) | 0);
            var db = makeDb(nm, rec);
            if (newV > oldV) {
                rec.version = newV;
                var tx = makeTx(db, [], 'versionchange');
                req.result = db; req.transaction = tx; req.readyState = 'done';
                lokiVm.memory.fireEvent(req, 'upgradeneeded',
                    { oldVersion: oldV, newVersion: newV, __proto__: IDBVersionChangeEvent.prototype });
                req.transaction = null;
            }
            succeed(req, db);
        });
        return req;
    });
    meth(IDBFactory.prototype, 'deleteDatabase', function deleteDatabase(name) {
        var nm = String(name);
        var req = newRequest(IDBOpenDBRequest.prototype, null, null);
        later(function () { delete store[nm]; succeed(req, undefined); });
        return req;
    });
    meth(IDBFactory.prototype, 'databases', function databases() {
        return Promise.resolve(Object.keys(store).map(function (k) { return { name: k, version: store[k].version }; }));
    });
    meth(IDBFactory.prototype, 'cmp', function cmp(a, b) { return a < b ? -1 : (a > b ? 1 : 0); });

    // IDBKeyRange 的静态方法
    ['only', 'lowerBound', 'upperBound', 'bound'].forEach(function (k) {
        var f = function () {
            var r = {}; r.__proto__ = IDBKeyRange.prototype;
            r.lower = arguments[0]; r.upper = arguments[k === 'bound' ? 1 : 0];
            r.lowerOpen = false; r.upperOpen = false;
            return r;
        };
        try { Object.defineProperty(f, 'name', { value: k, configurable: true }); } catch (e) { }
        lokiVm.safefunction(f);
        IDBKeyRange[k] = f;
    });

    var iDBFactory = {}; iDBFactory.__proto__ = IDBFactory.prototype;
    iDBFactory = lokiVm.proxy(iDBFactory);

    // 导出到全局(供 WindowAlign 对齐 window 名单)
    this.IDBFactory = IDBFactory; this.IDBRequest = IDBRequest;
    this.IDBOpenDBRequest = IDBOpenDBRequest; this.IDBDatabase = IDBDatabase;
    this.IDBTransaction = IDBTransaction; this.IDBObjectStore = IDBObjectStore;
    this.IDBIndex = IDBIndex; this.IDBCursor = IDBCursor; this.IDBKeyRange = IDBKeyRange;
    this.IDBVersionChangeEvent = IDBVersionChangeEvent;
    if (typeof this.DOMStringList === 'undefined') this.DOMStringList = DOMStringList;
    this.iDBFactory = iDBFactory;
}).call(this);
