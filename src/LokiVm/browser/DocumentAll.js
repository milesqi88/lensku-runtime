/**
 * DocumentAll.js —— document.all 的 [[IsHTMLDDA]] 语义
 *
 * document.all 是整个 Web 平台【唯一】带 [[IsHTMLDDA]] 内部槽的对象。
 * 它同时满足这一组自相矛盾的判定(这是 HTML 规范为兼容老 IE 代码留的后门):
 *
 *     "all" in document          → true
 *     document.all !== undefined → true      ← 存在
 *     document.all == undefined  → true      ← 又"等于" undefined
 *     typeof document.all        → "undefined"
 *     document.all.length        → 有值, 可索引
 *
 * ★ 纯 JS 造不出来 —— 没有任何办法让一个对象的 typeof 是 "undefined" 而 !== undefined。
 *   只能靠 V8 natives 的 %GetUndetectable(), 也就是 node 必须带 --allow-natives-syntax。
 *
 * 实测意义: 部分浏览器特征检测脚本使用 `document.all == undefined` 作为分支条件。补环境里这个判定是 false,
 * 于是整条 `<a>` 元素探针分支被跳过, 载荷里少一整段, 后面全部字节位移。
 * 排查时表现为"某个字节之后全乱", 极难定位到这里。
 *
 * 拿不到 natives 时【不硬造】: 宁可完全不定义 document.all(像老浏览器),
 * 也不要给一个 typeof 为 "object" 的假货 —— 那反而是个明确的补环境特征。
 * profile 的 manifest.requires.nodeFlags 里声明 --allow-natives-syntax, 加载器会提前报错。
 */
(function () {
    var u;
    try {
        u = eval('%GetUndetectable()');
    } catch (e) {
        lokiVm.memory.documentAllAvailable = false;
        return;   // 没有 --allow-natives-syntax, 什么都不做
    }

    // 真实 about:blank 里 document.all 是 [html, head, body] 三个元素
    var items = lokiVm.memory.documentAllItems;
    if (!items) {
        items = [];
        try { if (document.documentElement) items.push(document.documentElement); } catch (e) { }
        try { if (document.head) items.push(document.head); } catch (e) { }
        try { if (document.body) items.push(document.body); } catch (e) { }
    }

    for (var i = 0; i < items.length; i++) u[i] = items[i];
    u.length = items.length;
    u.item = function item(i) {
        if (typeof i === 'string') return u.namedItem(i);
        return (i >= 0 && i < u.length) ? u[i] : null;
    };
    u.namedItem = function namedItem(n) {
        for (var k = 0; k < u.length; k++) {
            var el = u[k];
            if (el && (el.id === n || el.name === n)) return el;
        }
        return null;
    };
    lokiVm.safefunction(u.item);
    lokiVm.safefunction(u.namedItem);

    try {
        // ★ 定义在【原型】上而不是 document 实例上 —— 真实 Chrome 里 document 的
        //   自有属性只有 location 一个, 往实例上加会让计数多出来(指纹脚本在数)。
        //   这里挂 HTMLDocument.prototype 是安全的: 它是专属原型, 不是 Object.prototype。
        var host = (typeof HTMLDocument !== 'undefined' && HTMLDocument.prototype) ? HTMLDocument.prototype : document;
        Object.defineProperty(host, 'all', {
            get: function all() { return u; },
            enumerable: false, configurable: true
        });
        lokiVm.memory.documentAll = u;
        lokiVm.memory.documentAllAvailable = true;
    } catch (e) {
        lokiVm.memory.documentAllAvailable = false;
    }
})();
