/**
 * NodeTree.js —— 节点之间的关系: parentElement / ownerDocument / 兄弟 / 子元素
 *
 * 这几个在框架里**一个都没有**(全库 grep 只有 <a> 自己写了个 ownerDocument)。
 * 它们不是冷门 API, 是每个 DOM 节点都有的东西, 缺了之后典型的塌法是:
 *
 *     el.parentElement.removeChild(el)
 *     → TypeError: Cannot read properties of undefined (reading 'removeChild')
 *
 * 常见 DOM 节点自移除模式依赖 parentElement —— 若缺失它，
 * 整个 VM 在这里抛异常退出, cookie 只算了一半。
 *
 * 树的来源是 lokiVm.memory.domTree(InitialDom.js 维护的 head/body 直接子节点)。
 * 不在这棵树里的节点(createElement 造出来还没插入的)一律返回 null —— 与浏览器一致。
 */
(function () {
    var N = (typeof Node !== 'undefined' && Node.prototype) ? Node.prototype : null;
    var E = (typeof Element !== 'undefined' && Element.prototype) ? Element.prototype : null;
    if (!N) return;

    function acc(proto, name, get) {
        if (!proto) return;
        try {
            var d = Object.getOwnPropertyDescriptor(proto, name);
            if (d && (d.get || d.set)) return;
            Object.defineProperty(proto, name, { get: get, enumerable: false, configurable: true });
        } catch (e) { }
    }

    function isElement(x) { return !!x && typeof x === 'object' && x.nodeType === 1; }
    function alive(el) { return lokiVm.memory.appendedNodes.indexOf(el) >= 0; }

    /** 找到 el 所在的兄弟列表(只认 head/body 这两条), 找不到返回 null */
    function siblings(el) {
        var t = lokiVm.memory.domTree;
        if (!t) return null;
        var lists = [t.head, t.body];
        for (var i = 0; i < lists.length; i++) {
            var xs = lists[i];
            if (!xs) continue;
            var live = [];
            for (var j = 0; j < xs.length; j++) if (alive(xs[j])) live.push(xs[j]);
            if (live.indexOf(el) >= 0) return live;
        }
        return null;
    }
    /** el 作为容器时的子节点列表 */
    function childrenOf(el) {
        var t = lokiVm.memory.domTree;
        if (!t) return null;
        if (el === document.head) return t.head.filter(alive);
        if (el === document.body) return t.body.filter(alive);
        return null;
    }

    acc(N, 'parentElement', function () {
        var p = this.parentNode;
        return isElement(p) ? p : null;
    });
    acc(N, 'ownerDocument', function () {
        return this === document ? null : document;
    });
    acc(N, 'previousSibling', function () {
        var xs = siblings(this); if (!xs) return null;
        var i = xs.indexOf(this); return i > 0 ? xs[i - 1] : null;
    });
    acc(N, 'nextSibling', function () {
        var xs = siblings(this); if (!xs) return null;
        var i = xs.indexOf(this); return (i >= 0 && i < xs.length - 1) ? xs[i + 1] : null;
    });
    acc(N, 'firstChild', function () { var xs = childrenOf(this); return xs && xs.length ? xs[0] : null; });
    acc(N, 'lastChild', function () { var xs = childrenOf(this); return xs && xs.length ? xs[xs.length - 1] : null; });

    acc(E, 'previousElementSibling', function () {
        var xs = siblings(this); if (!xs) return null;
        for (var i = xs.indexOf(this) - 1; i >= 0; i--) if (isElement(xs[i])) return xs[i];
        return null;
    });
    acc(E, 'nextElementSibling', function () {
        var xs = siblings(this); if (!xs) return null;
        for (var i = xs.indexOf(this) + 1; i > 0 && i < xs.length; i++) if (isElement(xs[i])) return xs[i];
        return null;
    });
    acc(E, 'firstElementChild', function () {
        var xs = childrenOf(this); if (!xs) return null;
        for (var i = 0; i < xs.length; i++) if (isElement(xs[i])) return xs[i];
        return null;
    });
    acc(E, 'lastElementChild', function () {
        var xs = childrenOf(this); if (!xs) return null;
        for (var i = xs.length - 1; i >= 0; i--) if (isElement(xs[i])) return xs[i];
        return null;
    });
    acc(E, 'children', function () { return childrenOf(this) || []; });

    if (E && typeof E.remove !== 'function') {
        E.remove = function remove() {
            var p = this.parentNode;
            if (p && typeof p.removeChild === 'function') p.removeChild(this);
        };
        lokiVm.safefunction(E.remove);
    }
})();
