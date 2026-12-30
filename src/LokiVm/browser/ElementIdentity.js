/**
 * ElementIdentity.js —— 元素的身份三件套: tagName / nodeName / nodeType
 *
 * 之前 loki 造出来的元素**没有这三个属性**(只有 head/body 等极少数在自己的桩里
 * 手写了 tagName)。后果不是报错, 是各种按标签名工作的东西静默失效:
 *
 *     document.getElementsByTagName('script')  →  0 个   (真实页面 3 个)
 *     Object.prototype.toString 之外没法判断元素类型
 *     el.nodeType === 1 这种最常见的「这是不是元素」判断一律为假
 *
 * 真实 Chrome 里这三个都在**原型上**(Element.prototype.tagName /
 * Node.prototype.nodeName / Node.prototype.nodeType), 元素实例上没有自有属性。
 * 所以这里也定义成原型访问器, 而不是给每个实例挂自有属性 ——
 * 挂自有属性会在 Object.keys(el) / for-in 里露出来。
 *
 * 标签名的来源: 包装 lokiVm.memory.htmlelements 的每个工厂, 造出来时打上 __tag__。
 * 这样 createElement 和 InitialDom 走的是同一条路。
 */
(function () {
    var HIDDEN = { enumerable: false, configurable: true };

    // ★ 标签名/节点类型记在 WeakMap 里, 不往元素上挂自有属性 ——
    //   真实 Chrome 里一个元素的自有属性个数是 0, 挂一个 __tag__ 就露馅。
    var TAG = lokiVm.memory.__tagMap__ = new WeakMap();
    var NT = lokiVm.memory.__nodeTypeMap__ = new WeakMap();
    function getTag(o){ try { return TAG.get(o); } catch (e) { return undefined; } }
    function setTag(o, v){ try { TAG.set(o, v); } catch (e) { } }

    function defineAccessor(proto, name, get, set) {
        if (!proto) return;
        try {
            var d = Object.getOwnPropertyDescriptor(proto, name);
            if (d && (d.get || d.set)) return;       // 已经是访问器就别动
            Object.defineProperty(proto, name, {
                get: get, set: set, enumerable: false, configurable: true
            });
        } catch (e) { }
    }

    var E = (typeof Element !== 'undefined' && Element.prototype) ? Element.prototype : null;
    var N = (typeof Node !== 'undefined' && Node.prototype) ? Node.prototype : null;

    function readTag() {
        // document 的 nodeName 是 "#document", 不是标签名(它没有标签)
        if (this === document) return '#document';
        var t = getTag(this);
        return t === undefined ? undefined : String(t).toUpperCase();
    }
    function writeTag(v) { setTag(this, v); }

    defineAccessor(E, 'tagName', function () {
        if (this === document) return undefined;
        var t = getTag(this);
        return t === undefined ? undefined : String(t).toUpperCase();
    }, writeTag);
    defineAccessor(N, 'nodeName', readTag, writeTag);
    defineAccessor(N, 'nodeType', function () {
        var n; try { n = NT.get(this); } catch (e) { }
        if (n !== undefined) return n;
        return getTag(this) !== undefined ? 1 : undefined;
    }, function (v) { try { NT.set(this, v); } catch (e) { } });

    // 每个工厂造出来的元素都打上 __tag__ —— createElement 与 InitialDom 共用
    var H = lokiVm.memory.htmlelements;
    if (H) {
        Object.keys(H).forEach(function (tag) {
            var orig = H[tag];
            if (typeof orig !== 'function') return;
            var wrapped = function () {
                // ★ 不能写 orig.apply(...) —— 页面会改写 Function.prototype.apply,
                //   若页面脚本改写了 Function.prototype.apply，直接调用它会导致静默返回 undefined（见 vm_safefunction.js）。
                var el = lokiVm.invoke(orig, this, arguments);
                if (el && typeof el === 'object' && getTag(el) === undefined) setTag(el, tag);
                return el;
            };
            try { Object.defineProperty(wrapped, 'name', Object.assign({ value: tag }, HIDDEN)); } catch (e) { }
            H[tag] = wrapped;
        });
    }

    // document 自己: nodeType 9 / nodeName "#document"; tagName 是 undefined。
    try { NT.set(document, 9); } catch (e) { }

    /**
     * ★ 三个单例元素(html / head / body)的自有属性要挪到各自的专属原型上。
     *
     * 真实 Chrome 里 Object.getOwnPropertyNames(document.documentElement) 是 **[]** ——
     * tagName/nodeType/clientWidth/getAttribute 全在原型上。loki 这边 documentElement
     * 有 14 个自有属性, head/body 也各有一批, 一数就对不上。
     * 而且自有的 getAttribute(恒返回 null)会遮住 Element.prototype 那个能真正读属性的,
     * setAttribute 更是个空函数 —— 写进去的属性根本读不回来。
     *
     * 只对这三个做: 它们的原型(HTMLHtmlElement/HTMLHeadElement/HTMLBodyElement.prototype)
     * 是**专属原型**, 一个文档里各自只有一个实例, 挪上去不会串到别的元素。
     */
    [['html', document.documentElement], ['head', document.head], ['body', document.body]].forEach(function (pair) {
        var el = pair[1];
        if (!el || typeof el !== 'object') return;
        if (getTag(el) === undefined) setTag(el, pair[0]);
        var proto = Object.getPrototypeOf(el);
        if (!proto || proto === Object.prototype) return;   // 没有专属原型就别动
        Object.getOwnPropertyNames(el).forEach(function (n) {
            try {
                var d = Object.getOwnPropertyDescriptor(el, n);
                if (!d || !d.configurable) return;
                if (n === 'tagName' || n === 'nodeName') { setTag(el, String(d.value || pair[0])); delete el[n]; return; }
                if (n === 'nodeType') { NT.set(el, d.value); delete el[n]; return; }
                // 恒返回 null 的 getAttribute / 空 setAttribute: 直接删掉,
                // Element.prototype 上那对能真正存取属性的就露出来了
                if ((n === 'getAttribute' || n === 'setAttribute') && typeof d.value === 'function') { delete el[n]; return; }
                if (!Object.getOwnPropertyDescriptor(proto, n)) Object.defineProperty(proto, n, d);
                delete el[n];
            } catch (e) { }
        });
    });
})();
