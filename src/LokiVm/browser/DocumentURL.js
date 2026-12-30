/**
 * DocumentURL.js —— document 上与「文档身份」相关的一批属性
 *
 * 实测 loki vs 真实 Chrome（同一份页面），下面这些全是 undefined 或错值：
 *
 *   document.URL / documentURI / baseURI / domain   undefined
 *   document.contentType / readyState / doctype     undefined
 *   document.scripts / forms / links / images       undefined
 *   document.referrer                               loki 返回页面自身 URL, 浏览器是 ''
 *   location.ancestorOrigins                        undefined
 *
 * ★ 这批属性紧挨着 <a> 的 URL 解析被使用：指纹脚本常用 <a> 解析出的分量
 *   去和 document.URL / baseURI / domain 对照。少一个就是一次 undefined。
 *
 * 站点相关的取值（referrer、页面里有几个 <script>）由 target 注入
 * （targets/<站点>/target.json 的 memory.documentData），不写死在框架里。
 */
(function () {
    var D = lokiVm.memory.documentData || {};

    function href() {
        try { return (typeof location !== 'undefined' && location) ? String(location.href) : ''; }
        catch (e) { return ''; }
    }
    function hostname() {
        try { return (typeof location !== 'undefined' && location) ? String(location.hostname) : ''; }
        catch (e) { return ''; }
    }
    function acc(obj, name, get, set) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        var d = { get: get, enumerable: true, configurable: true };
        if (set) { lokiVm.safefunction(set); d.set = set; }
        try { Object.defineProperty(obj, name, d); } catch (e) { }
    }

    acc(document, 'URL', function () { return href(); });
    acc(document, 'documentURI', function () { return href(); });
    acc(document, 'baseURI', function () { return href(); });
    acc(document, 'domain', function () { return hostname(); }, function () { });
    // referrer 是站点/导航相关的运行时值, 默认空串(直接打开页面时浏览器就是空串)
    acc(document, 'referrer', function () { return D.referrer === undefined ? '' : String(D.referrer); });
    acc(document, 'contentType', function () { return D.contentType || 'text/html'; });
    acc(document, 'readyState', function () { return D.readyState || 'complete'; });
    // title / compatMode: loki 原本是 undefined。compatMode 只有两种取值,
    // 标准模式(有 <!doctype html>)是 'CSS1Compat', 怪异模式是 'BackCompat'。
    acc(document, 'title', function () { return D.title === undefined ? '' : String(D.title); },
        function (v) { D.title = String(v); });
    acc(document, 'compatMode', function () { return D.compatMode || 'CSS1Compat'; });

    // ---- doctype ----
    var DocumentType = function DocumentType() { throw new TypeError('Illegal constructor'); };
    lokiVm.safefunction(DocumentType);
    Object.defineProperty(DocumentType.prototype, Symbol.toStringTag, { value: 'DocumentType', configurable: true });
    var dt = {};
    dt.__proto__ = DocumentType.prototype;
    dt.name = D.doctype === undefined ? 'html' : D.doctype;
    dt.publicId = ''; dt.systemId = '';
    acc(document, 'doctype', function () { return dt; });

    // ---- scripts / forms / links / images ----
    // 真实浏览器返回 HTMLCollection。数量与页面有关, 由 target 给
    // (例如包含多个内联与外链 <script> 的页面文档)。
    function collection(n) {
        var c = {};
        try { c.__proto__ = (typeof HTMLCollection !== 'undefined') ? HTMLCollection.prototype : Object.prototype; }
        catch (e) { }
        Object.defineProperty(c, 'length', { value: n | 0, enumerable: true, configurable: true });
        c.item = function item(i) { return this[i] === undefined ? null : this[i]; };
        lokiVm.safefunction(c.item);
        c.namedItem = function namedItem() { return null; };
        lokiVm.safefunction(c.namedItem);
        return c;
    }
    acc(document, 'scripts', function () { return collection(D.scriptCount === undefined ? 3 : D.scriptCount); });
    acc(document, 'forms', function () { return collection(D.formCount || 0); });
    acc(document, 'links', function () { return collection(D.linkCount || 0); });
    acc(document, 'images', function () { return collection(D.imageCount || 0); });
    acc(document, 'embeds', function () { return collection(0); });
    acc(document, 'plugins', function () { return collection(0); });

    // ---- location.ancestorOrigins ----
    // 顶层文档里是个 length 为 0 的 DOMStringList
    try {
        var DOMStringList = function DOMStringList() { throw new TypeError('Illegal constructor'); };
        lokiVm.safefunction(DOMStringList);
        Object.defineProperty(DOMStringList.prototype, Symbol.toStringTag,
            { value: 'DOMStringList', configurable: true });
        var lst = {};
        lst.__proto__ = DOMStringList.prototype;
        Object.defineProperty(lst, 'length', { value: 0, enumerable: true, configurable: true });
        lst.item = function item() { return null; }; lokiVm.safefunction(lst.item);
        lst.contains = function contains() { return false; }; lokiVm.safefunction(lst.contains);
        acc(location, 'ancestorOrigins', function () { return lst; });
    } catch (e) { }
})();
