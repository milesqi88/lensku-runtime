/**
 * HTMLElements/HTMLAnchorElement.js
 */


var HTMLAnchorElement =function HTMLAnchorElement(){
    throw new TypeError("Illegal constructor");
};  lokiVm.safefunction(HTMLAnchorElement);
Object.defineProperties(HTMLAnchorElement.prototype , {
    [Symbol.toStringTag]: {
        value: "HTMLAnchorElement",
        configurable: true
    }
});

HTMLAnchorElement.prototype.__proto__ = HTMLElement.prototype

//真实的div
lokiVm.memory.htmlelements["a"] = function(){
    var a =  new (function(){});

    a.accessKey = ""
    a.ariaAtomic = null
    a.ariaAutoComplete = null
    a.ariaBusy = null
    a.ariaChecked = null
    a.ariaColCount = null
    a.ariaColIndex = null
    a.ariaColSpan = null
    a.ariaCurrent = null
    a.ariaDescription = null
    a.ariaDisabled = null
    a.ariaExpanded = null
    a.ariaHasPopup = null
    a.ariaHidden = null
    a.ariaInvalid = null
    a.ariaKeyShortcuts = null
    a.ariaLabel = null
    a.ariaLevel = null
    a.variaLive = null
    a.ariaModal = null
    a.ariaMultiLine = null
    a.ariaMultiSelectable = null
    a.ariaOrientation = null
    a.ariaPlaceholder = null
    a.ariaPosInSet = null
    a.ariaPressed = null
    a.ariaReadOnly = null
    a.ariaRelevant = null
    a.ariaRequired = null
    a.ariaRoleDescription = null
    a.ariaRowCount = null
    a.ariaRowIndex = null
    a.ariaRowSpan = null
    a.ariaSelected = null
    a.ariaSetSize = null
    a.ariaSort = null
    a.ariaValueMax = null
    a.ariaValueMin = null
    a.ariaValueNow = null
    a.ariaValueText = null
    a.assignedSlot = null

    a.autocapitalize = ""
    a.autofocus = false
    a.baseURI = (typeof document !== 'undefined' && document && document.baseURI)
        ? document.baseURI
        : ((typeof location !== 'undefined' && location && location.href) ? String(location.href) : 'about:blank')
    a.charset = ""
    a.childElementCount = 0

    a.className = ""
    a.clientHeight = 0
    a.clientLeft = 0
    a.clientTop = 0
    a.clientWidth = 0
    a.contentEditable = "inherit"
    a.coords = ""

    a.dir = ""
    a.download = ""
    a.draggable = true
    a.elementTiming = ""
    a.enterKeyHint = ""  
    a.firstChild = null
    a.firstElementChild = null
    a.hidden = false
    a.hrefTranslate = ""
    a.hreflang = ""
    // id 不再写成实例自有属性 —— Element.prototype 上有可写存取器,
    // 这里留空即可; 写了反而会把原型存取器遮住。
    a.inert = false
    a.innerHTML = ""
    a.innerText = ""
    a.inputMode = ""
    a.isConnected = false
    a.isContentEditable = false
    a.lang = ""
    a.lastChild = null
    a.lastElementChild = null
    a.localName = "a"
    a.name = ""
    a.namespaceURI = "http://www.w3.org/1999/xhtml"
    a.nextElementSibling = null
    a.nextSibling = null
    a.nodeName = "A"
    a.nodeType = 1
    a.nodeValue = null
    a.nonce = ""
    a.offsetHeight = 0
    a.offsetLeft = 0
    a.offsetParent = null
    a.offsetTop = 0
    a.offsetWidth = 0
    a.onabort = null
    a.onanimationend = null
    a.onanimationiteration = null
    a.onanimationstart = null
    a.onauxclick = null
    a.onbeforecopy = null
  

    a.outerText = ""
    a.ownerDocument = document


    a.ping = ""



    a.scrollHeight = 0
    a.scrollLeft = 0
    a.scrollTop = 0
    a.scrollWidth = 0
    // a.search = "?uname=aaaa"
    a.shadowRoot = null
    a.shape = ""
    a.slot = ""
    a.spellcheck = true

    a.tabIndex = 0
    a.tagName = "A"
    a.target = ""
    a.text = ""
    a.textContent = ""
    a.title = ""
    a.translate = true
    a.type = ""
    a.virtualKeyboardPolicy = ""

    /////////////////////////////////////////////
    a.__proto__ = HTMLAnchorElement.prototype;
    return lokiVm.proxy(a);
};

// ---------------------------------------------------------------- URL 解析
//
// ★ 之前 <a> 元素**完全不做 URL 解析**：pathname / search 直接是 undefined，
//   host 里混着协议，相对 URL 原样返回，toString() 返回 "[object HTMLAnchorElement]"，
//   而 href / origin / outerHTML 不应写死为静态站点默认值。
//
//   而把相对 URL 解析成绝对、再拆出各部分，正是 <a> 在指纹脚本里的**唯一**用途。
//   实测意义：脚本常通过创建 <a> 并赋值 href 再读取 pathname/search 来解析相对 URL，
//   读到 undefined 后整段采集中止 —— 浏览器接着会创建 form/input/canvas… 共 38 个元素，
//   loki 到第 5 个就停了，于是 canvas 指纹、Worker 采集全都没跑。
//
// 与真实浏览器一致的两点：
//   - 这些都定义在 **prototype** 上(实例自有属性里不该有它们)
//   - 解析基准是文档的 location，相对 URL 要解析成绝对 URL
(function () {
    function base() {
        try {
            var h = (typeof location !== 'undefined' && location && location.href) ? String(location.href) : '';
            return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(h) ? h : undefined;
        } catch (e) { return undefined; }
    }
    function parse(raw) {
        if (raw === undefined || raw === null) return null;
        try { return new URL(String(raw), base()); } catch (e) { return null; }
    }
    function acc(name, get, set) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        var d = { get: get, enumerable: true, configurable: true };
        if (set) {
            try { Object.defineProperty(set, 'name', { value: 'set ' + name, configurable: true }); } catch (e) { }
            lokiVm.safefunction(set);
            d.set = set;
        }
        Object.defineProperty(HTMLAnchorElement.prototype, name, d);
    }

    acc('href',
        function () {
            var u = parse(this.__rawHref__);
            // 解析不了时浏览器原样返回属性值
            return u ? u.href : (this.__rawHref__ === undefined ? '' : String(this.__rawHref__));
        },
        function (v) {
            Object.defineProperty(this, '__rawHref__',
                { value: String(v), writable: true, enumerable: false, configurable: true });
        });

    // 解析不出来时, 各分量返回空串(与浏览器一致)
    [['protocol', 'protocol'], ['host', 'host'], ['hostname', 'hostname'], ['port', 'port'],
     ['pathname', 'pathname'], ['search', 'search'], ['hash', 'hash'],
     ['username', 'username'], ['password', 'password']].forEach(function (pair) {
        acc(pair[0], function () {
            var u = parse(this.__rawHref__);
            return u ? u[pair[1]] : '';
        }, function (v) {
            var u = parse(this.__rawHref__);
            if (!u) return;
            try { u[pair[1]] = v; this.href = u.href; } catch (e) { }
        });
    });

    acc('origin', function () {
        var u = parse(this.__rawHref__);
        return u ? u.origin : '';
    });

    // ★ a.toString() 返回的是 href, 不是 "[object HTMLAnchorElement]"
    HTMLAnchorElement.prototype.toString = function toString() { return this.href; };
    lokiVm.safefunction(HTMLAnchorElement.prototype.toString);

    // outerHTML 跟着 href 走, 不能是写死的
    Object.defineProperty(HTMLAnchorElement.prototype, 'outerHTML', {
        get: function () {
            var raw = this.__rawHref__;
            return raw === undefined ? '<a></a>'
                : '<a href="' + String(this.href).replace(/"/g, '&quot;') + '"></a>';
        },
        enumerable: true, configurable: true
    });
})();
