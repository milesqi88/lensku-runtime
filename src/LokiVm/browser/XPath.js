/**
 * XPath.js —— document.evaluate / XPathResult / querySelectorAll
 *
 * 为什么补这些: coverage_r1.js 把「第 1 轮内浏览器调过、loki 一次没调」的函数
 * 收敛到 34 个, 逐个求值后是一整块**自动化 / 浏览器家族检测**:
 *
 *     "//html"  "username"  "password"  "textContent"  "addLink"  "all"
 *     " Edg"  " OPR/"  "Bdbox_"  "Crosswalk"  "xwalk"  "webstore"  "runtime"
 *     "x-pw-glass"(Playwright)  "data-kantu"(UI.Vision)  "bd_searchbox_interface"
 *     "FaveIconJavaInterface,jesion"  "_doc"  "_ast"  "arity"
 *     "try{return __filename;}catch(e){}"   ← Node 检测
 *     "try{return __dirname;}catch(e){}"
 *     "try{return (window instanceof Window);}catch(e){}"
 *
 * `"//html"` 是 XPath, 而 loki 里 `document.evaluate` 是 **undefined** ——
 * `document.querySelectorAll` 同样没有, `XPathResult` 只有个空构造器、连常量都没有。
 * 缺一个入口, 后面整块就都不跑了。
 *
 * ⚠️ 实现范围是**够用**而不是完整: 支持 `//tag`、`//*`、`/html`、`.//tag`、
 *    `//tag[@attr='v']`、`count(...)`, 以及 querySelectorAll 的
 *    标签 / #id / .class / [attr] / 逗号并列。指纹脚本用的就是这些形状。
 *    遇到不支持的表达式返回空结果而不是抛 —— 与"页面上没有匹配节点"同效,
 *    比抛异常安全(抛出去会被 VM 当成环境异常)。
 */
(function () {
    /* ---------------- XPathResult ---------------- */
    var XPathResult = function XPathResult() { throw new TypeError('Illegal constructor'); };
    if (typeof this.XPathResult === 'function') XPathResult = this.XPathResult;
    lokiVm.safefunction(XPathResult);
    var CONSTS = {
        ANY_TYPE: 0, NUMBER_TYPE: 1, STRING_TYPE: 2, BOOLEAN_TYPE: 3,
        UNORDERED_NODE_ITERATOR_TYPE: 4, ORDERED_NODE_ITERATOR_TYPE: 5,
        UNORDERED_NODE_SNAPSHOT_TYPE: 6, ORDERED_NODE_SNAPSHOT_TYPE: 7,
        ANY_UNORDERED_NODE_TYPE: 8, FIRST_ORDERED_NODE_TYPE: 9
    };
    // 常量在**构造器和原型上都有**(真实浏览器就是这样)
    Object.keys(CONSTS).forEach(function (k) {
        try { Object.defineProperty(XPathResult, k, { value: CONSTS[k], enumerable: true, configurable: false, writable: false }); } catch (e) { }
        try { Object.defineProperty(XPathResult.prototype, k, { value: CONSTS[k], enumerable: true, configurable: false, writable: false }); } catch (e) { }
    });
    try { Object.defineProperty(XPathResult.prototype, Symbol.toStringTag, { value: 'XPathResult', configurable: true }); } catch (e) { }

    function meth(proto, name, fn, len) {
        try { Object.defineProperty(fn, 'name', { value: name, configurable: true }); } catch (e) { }
        if (typeof len === 'number') { try { Object.defineProperty(fn, 'length', { value: len, configurable: true }); } catch (e) { } }
        lokiVm.safefunction(fn);
        Object.defineProperty(proto, name, { value: fn, writable: true, enumerable: true, configurable: true });
    }
    meth(XPathResult.prototype, 'iterateNext', function iterateNext() {
        var n = this.__nodes__ || [];
        return (this.__i__ < n.length) ? n[this.__i__++] : null;
    }, 0);
    meth(XPathResult.prototype, 'snapshotItem', function snapshotItem(i) {
        var n = this.__nodes__ || [];
        return (i >= 0 && i < n.length) ? n[i] : null;
    }, 1);

    function makeResult(type, nodes, prim) {
        var r = {}; r.__proto__ = XPathResult.prototype;
        nodes = nodes || [];
        r.__nodes__ = nodes; r.__i__ = 0;
        r.resultType = type;
        r.invalidIteratorState = false;
        r.snapshotLength = (type === 6 || type === 7) ? nodes.length : 0;
        r.singleNodeValue = (type === 8 || type === 9) ? (nodes[0] || null) : null;
        r.numberValue = (prim && typeof prim.number === 'number') ? prim.number : (type === 1 ? nodes.length : 0);
        r.stringValue = (prim && typeof prim.string === 'string') ? prim.string : '';
        r.booleanValue = (prim && typeof prim.bool === 'boolean') ? prim.bool : nodes.length > 0;
        return r;
    }

    /* ---------------- 遍历 loki 这棵(很小的)DOM 树 ---------------- */
    function allNodes() {
        var out = [];
        function push(x) { if (x && out.indexOf(x) < 0) out.push(x); }
        try { push(document.documentElement); } catch (e) { }
        try { push(document.head); } catch (e) { }
        try { push(document.body); } catch (e) { }
        var t = lokiVm.memory.domTree;
        var alive = lokiVm.memory.appendedNodes || [];
        if (t) {
            [t.head, t.body].forEach(function (xs) {
                if (!xs) return;
                for (var i = 0; i < xs.length; i++) if (alive.indexOf(xs[i]) >= 0) push(xs[i]);
            });
        }
        return out;
    }
    function tagOf(el) {
        try { return String(el.tagName || '').toLowerCase(); } catch (e) { return ''; }
    }
    function attrOf(el, n) {
        try { return el.getAttribute ? el.getAttribute(n) : null; } catch (e) { return null; }
    }

    /** 只解析指纹脚本会用的那几种形状; 其余返回 null 表示"不支持" */
    function selectXPath(expr) {
        var s = String(expr).trim();
        var m = /^count\((.*)\)$/.exec(s);
        if (m) { var inner = selectXPath(m[1]); return inner ? { nodes: inner.nodes, number: inner.nodes.length } : null; }
        s = s.replace(/^\.?\/\//, '//');
        var pred = null;
        var pm = /^(.*?)\[@([A-Za-z_:][-\w:.]*)(?:\s*=\s*['"]([^'"]*)['"])?\]$/.exec(s);
        if (pm) { s = pm[1]; pred = { attr: pm[2], val: pm[3] }; }
        var want = null, deep = false;
        if (/^\/\//.test(s)) { deep = true; want = s.slice(2); }
        else if (/^\//.test(s)) { want = s.replace(/^\/+/, '').split('/').pop(); }
        else want = s;
        if (!want || /[()\[\]|]/.test(want)) return null;
        var nodes = allNodes().filter(function (el) {
            if (want !== '*' && tagOf(el) !== want.toLowerCase()) return false;
            if (pred) {
                var v = attrOf(el, pred.attr);
                if (v === null || v === undefined) return false;
                if (pred.val !== undefined && String(v) !== pred.val) return false;
            }
            return true;
        });
        void deep;
        return { nodes: nodes };
    }

    function evaluate(expression, contextNode, resolver, type, result) {
        var t = (type === undefined || type === null) ? 0 : (type | 0);
        var sel = null;
        try { sel = selectXPath(expression); } catch (e) { sel = null; }
        var nodes = sel ? sel.nodes : [];
        var prim = sel && typeof sel.number === 'number' ? { number: sel.number } : null;
        if (t === 0) t = nodes.length ? 4 : 4;
        return makeResult(t, nodes, prim);
    }
    meth(document, 'evaluate', function evaluate_(expression, contextNode, resolver, type, result) {
        return evaluate(expression, contextNode, resolver, type, result);
    }, 5);
    try { Object.defineProperty(document.evaluate, 'name', { value: 'evaluate', configurable: true }); } catch (e) { }

    meth(document, 'createExpression', function createExpression(expression) {
        var e = {};
        e.__expr__ = expression;
        e.evaluate = function evaluate(contextNode, type, result) { return evaluate2(e.__expr__, contextNode, type); };
        lokiVm.safefunction(e.evaluate);
        return e;
    }, 2);
    function evaluate2(expr, ctxNode, type) { return evaluate(expr, ctxNode, null, type, null); }
    meth(document, 'createNSResolver', function createNSResolver(nodeResolver) {
        var f = function lookupNamespaceURI() { return null; };
        lokiVm.safefunction(f);
        return f;
    }, 1);

    /* ---------------- querySelector / querySelectorAll ---------------- */
    function matchOne(el, sel) {
        sel = sel.trim();
        if (!sel) return false;
        var m;
        if ((m = /^#([-\w]+)$/.exec(sel))) { try { return String(el.id) === m[1]; } catch (e) { return false; } }
        if ((m = /^\.([-\w]+)$/.exec(sel))) {
            var c; try { c = String(el.className || ''); } catch (e) { return false; }
            return (' ' + c + ' ').indexOf(' ' + m[1] + ' ') >= 0;
        }
        if ((m = /^\[([A-Za-z_:][-\w:.]*)(?:\s*=\s*['"]?([^\]'"]*)['"]?)?\]$/.exec(sel))) {
            var v = attrOf(el, m[1]);
            if (v === null || v === undefined) return false;
            return m[2] === undefined || String(v) === m[2];
        }
        if (/^[A-Za-z][-\w]*$/.test(sel)) return tagOf(el) === sel.toLowerCase();
        if (sel === '*') return true;
        return false;   // 组合选择器不支持: 返回不匹配, 不抛
    }
    function queryAll(selectors) {
        var parts = String(selectors).split(',');
        var all = allNodes(), out = [];
        for (var i = 0; i < all.length; i++) {
            for (var j = 0; j < parts.length; j++) {
                if (matchOne(all[i], parts[j])) { out.push(all[i]); break; }
            }
        }
        return out;
    }
    function nodeList(arr) {
        var l = {};
        try { l.__proto__ = (typeof NodeList !== 'undefined') ? NodeList.prototype : Object.prototype; } catch (e) { }
        for (var i = 0; i < arr.length; i++) l[i] = arr[i];
        Object.defineProperty(l, 'length', { value: arr.length, enumerable: true, configurable: true });
        l.item = function item(i) { return arr[i] === undefined ? null : arr[i]; };
        lokiVm.safefunction(l.item);
        l.forEach = function forEach(cb, thisArg) { for (var k = 0; k < arr.length; k++) lokiVm.invoke(cb, thisArg, [arr[k], k, l]); };
        lokiVm.safefunction(l.forEach);
        return l;
    }
    meth(document, 'querySelectorAll', function querySelectorAll(selectors) {
        return nodeList(queryAll(selectors));
    }, 1);
    // 原来的 querySelector 恒返回 null, 换成走同一套选择器
    meth(document, 'querySelector', function querySelector(selectors) {
        var r = queryAll(selectors);
        return r.length ? r[0] : null;
    }, 1);
    if (typeof Element !== 'undefined' && Element.prototype) {
        meth(Element.prototype, 'querySelectorAll', function querySelectorAll(selectors) {
            return nodeList(queryAll(selectors));
        }, 1);
        meth(Element.prototype, 'querySelector', function querySelector(selectors) {
            var r = queryAll(selectors);
            return r.length ? r[0] : null;
        }, 1);
        meth(Element.prototype, 'matches', function matches(selectors) {
            var parts = String(selectors).split(',');
            for (var j = 0; j < parts.length; j++) if (matchOne(this, parts[j])) return true;
            return false;
        }, 1);
        meth(Element.prototype, 'closest', function closest(selectors) {
            var el = this;
            while (el && el.nodeType === 1) {
                if (el.matches && el.matches(selectors)) return el;
                el = el.parentElement;
            }
            return null;
        }, 1);
    }

    /* ---------------- XPathEvaluator / XPathExpression ---------------- */
    var XPathEvaluator = (typeof this.XPathEvaluator === 'function') ? this.XPathEvaluator
        : function XPathEvaluator() { };
    lokiVm.safefunction(XPathEvaluator);
    meth(XPathEvaluator.prototype, 'evaluate', function evaluate(expression, contextNode, resolver, type) {
        return evaluate2(expression, contextNode, type);
    }, 4);
    meth(XPathEvaluator.prototype, 'createExpression', function createExpression(expression) {
        return document.createExpression(expression);
    }, 2);
    meth(XPathEvaluator.prototype, 'createNSResolver', function createNSResolver(n) {
        return document.createNSResolver(n);
    }, 1);

    this.XPathResult = XPathResult;
    this.XPathEvaluator = XPathEvaluator;
}).call(this);
