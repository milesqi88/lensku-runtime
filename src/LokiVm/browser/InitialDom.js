/**
 * InitialDom.js —— 页面**自带的那些元素**
 *
 * 之前 loki 的 document 是空的: 没有 <meta>、没有 <script>、head/body 没有子节点。
 * 对于会读取初始文档结构的脚本，初始化时往往需要查询页面自带节点:
 *
 *     var m = document.getElementById('<element-id>');   // 读取初始 <meta> 节点
 *     var r = m.getAttribute('r');                    // 读它的属性
 *     m.parentNode.removeChild(m);                    // 用完删掉
 *
 * document 是空的 => getElementById 返回 undefined => 后面两步整段跳过 =>
 * VM 沿着另一条分支往下跑, **不报错**, 照样吐出一个 cookie —— 只是服务端不认。
 * (实测: 浏览器 38 步 DOM 操作, loki 只有 11 步, 第 3 步就分了。)
 *
 * 所以初始 DOM 必须能描述。数据来自 target 的 `memory.initialDom`, 或调用方
 * 运行时传 `config.initialDom` —— 动态页面初始节点可按次传入，无需写死进 target.json。
 *
 *     initialDom: [
 *       { tag: 'meta', parent: 'head', attrs: { id: 'xx', content: '…', r: 'm' } },
 *       { tag: 'script', parent: 'head', attrs: { src: '…' } },
 *     ]
 *
 * ⚠️ 顺序即文档顺序: getElementsByTagName / document.scripts 按这个顺序返回。
 */
(function () {
    var list = lokiVm.memory.initialDom;
    if (!list || !list.length) return;

    // 文档树: 维护 head/body 直接子节点列表，供 getElementById / getElementsByTagName 查询。
    var tree = lokiVm.memory.domTree = { head: [], body: [] };

    function build(spec) {
        var tag = String(spec.tag || '').toLowerCase();
        var factory = lokiVm.memory.htmlelements[tag];
        if (!factory) return null;
        var el;
        try { el = factory(); } catch (e) { return null; }
        if (!el) return null;
        var attrs = spec.attrs || {};
        for (var k in attrs) {
            if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
            try { el.setAttribute(k, attrs[k]); } catch (e) { try { el[k] = attrs[k]; } catch (e2) { } }
        }
        return el;
    }

    for (var i = 0; i < list.length; i++) {
        var spec = list[i];
        var el = build(spec);
        if (!el) continue;
        var where = spec.parent === 'body' ? 'body' : 'head';
        var parent = where === 'body' ? document.body : document.head;
        try { el.parentNode = parent; } catch (e) { }
        tree[where].push(el);
        // getElementById 查的是这张表; contains/childNodes 查的是 child/appendedNodes
        lokiVm.memory.RunElementList.push(el);
        lokiVm.memory.child.push(el);
        if (lokiVm.memory.appendedNodes.indexOf(el) < 0) lokiVm.memory.appendedNodes.push(el);
    }

    function all() { return tree.head.concat(tree.body); }
    function alive(el) { return lokiVm.memory.appendedNodes.indexOf(el) >= 0; }

    // ★ 原来的 getElementsByTagName 是写死的: 每次调用【现造一个】该标签的元素返回,
    //   所以 getElementsByTagName('script') 永远返回 1 个凭空出现的 <script>
    //   (真实页面里是 3 个真的)。声明了 initialDom 的站点改用真实文档树。
    function match(name) {
        var n = String(name).toLowerCase();
        var out = [], xs = all();
        for (var i = 0; i < xs.length; i++) {
            if (!alive(xs[i])) continue;
            var t = String(xs[i].tagName || '').toLowerCase();
            if (n === '*' || t === n) out.push(xs[i]);
        }
        return out;
    }

    /**
     * ★ 必须是【活的】HTMLCollection, 不能是数组快照。
     *
     * 典型 DOM 移除写法如下:
     *     for (i = 0; i < list.length; i++) { if (list[i].getAttribute('r')=='m') 删掉 }
     * list 是活的, 删掉一个后面就整体前移, 所以它实际只处理到隔一个 ——
     * 浏览器的操作序列是 读,删,读,删(两轮), 快照数组则是 读,读,删,读,删。
     * 这个顺序差直接决定后面喂给指纹算法的数据, 不是无关紧要的实现细节。
     *
     * 另外真实的返回值是 HTMLCollection, 不是 Array: 没有 filter/push/map,
     * Object.prototype.toString 得到 "[object HTMLCollection]"。
     */
    function liveCollection(name) {
        var target = Object.create(typeof HTMLCollection !== 'undefined' ? HTMLCollection.prototype : Object.prototype);
        var handler = {
            get: function (t, k, r) {
                if (k === 'length') return match(name).length;
                if (typeof k === 'string' && /^\d+$/.test(k)) {
                    var xs = match(name);
                    return Number(k) < xs.length ? xs[Number(k)] : undefined;
                }
                if (k === 'item') return itemFn;
                if (k === 'namedItem') return namedFn;
                return Reflect.get(t, k, r);
            },
            has: function (t, k) {
                if (k === 'length' || k === 'item' || k === 'namedItem') return true;
                if (typeof k === 'string' && /^\d+$/.test(k)) return Number(k) < match(name).length;
                return Reflect.has(t, k);
            },
            ownKeys: function (t) {
                var xs = match(name), keys = [];
                for (var i = 0; i < xs.length; i++) keys.push(String(i));
                return keys.concat(Reflect.ownKeys(t).filter(function (k) { return keys.indexOf(k) < 0; }));
            },
            getOwnPropertyDescriptor: function (t, k) {
                if (typeof k === 'string' && /^\d+$/.test(k)) {
                    var xs = match(name);
                    if (Number(k) < xs.length) return { value: xs[Number(k)], writable: false, enumerable: true, configurable: true };
                }
                return Reflect.getOwnPropertyDescriptor(t, k);
            }
        };
        var proxy = new Proxy(target, handler);
        var itemFn = function item(i) { var xs = match(name); return i >= 0 && i < xs.length ? xs[i] : null; };
        var namedFn = function namedItem(id) {
            var xs = match(name);
            for (var i = 0; i < xs.length; i++) if (xs[i].id === id || xs[i].name === id) return xs[i];
            return null;
        };
        lokiVm.safefunction(itemFn); lokiVm.safefunction(namedFn);
        return proxy;
    }

    document.getElementsByTagName = function getElementsByTagName(name) {
        return liveCollection(name);
    }; lokiVm.safefunction(document.getElementsByTagName);

    // document.scripts 也跟着文档树走(DocumentURL.js 里那份是按数量伪造的)
    try {
        Object.defineProperty(document, 'scripts', {
            get: function () { return document.getElementsByTagName('script'); },
            configurable: true, enumerable: false
        });
    } catch (e) { }
})();

// ★ 上面这些(以及 DocumentURL.js 那一批)都是直接挂到 document 实例上的,
//   而真实 Chrome 里 document 的自有属性【只有 location 一个】。
//   所有桩加载完了, 再挪一次。
try { lokiVm.hoistDocumentProps(); } catch (e) { }

/**
 * ★ documentElement / body / head / referrer 在真实 Chrome 里是
 *   Document.prototype 上的【访问器】, 不是数据属性。
 *   getOwnPropertyDescriptor 一查就是 {get, set}, 有 value 的话形状就对不上。
 *   迁移完成之后统一转一遍。
 */
(function () {
    if (typeof HTMLDocument === 'undefined' || !HTMLDocument.prototype) return;
    // documentElement 挂在 Document.prototype(再上一层), body/head 在 HTMLDocument.prototype,
    // 所以要沿原型链找到真正的持有者。
    function holderOf(n) {
        var p = HTMLDocument.prototype, k = 0;
        while (p && k < 4) {
            if (Object.getOwnPropertyDescriptor(p, n)) return p;
            p = Object.getPrototypeOf(p); k++;
        }
        return null;
    }
    ['documentElement', 'body', 'head', 'referrer', 'title'].forEach(function (n) {
        try {
            var holder = holderOf(n);
            if (!holder) return;
            var d = Object.getOwnPropertyDescriptor(holder, n);
            if (!d || d.get || !d.configurable) return;
            var v = d.value;
            var get = function () { return v; };
            var set = function (x) { v = x; };
            try { Object.defineProperty(get, 'name', { value: 'get ' + n, configurable: true }); } catch (e) { }
            try { Object.defineProperty(set, 'name', { value: 'set ' + n, configurable: true }); } catch (e) { }
            lokiVm.safefunction(get); lokiVm.safefunction(set);
            Object.defineProperty(holder, n, {
                get: get, set: set, enumerable: d.enumerable, configurable: true
            });
        } catch (e) { }
    });
})();
