/**
 *  Document.js
 */

var Document = function Document(){                   
    // Document 是可以被new的
    }; lokiVm.safefunction(Document)
Object.defineProperties(Document.prototype,{
    [Symbol.toStringTag]: {
        value: "Document",
        configurable:true
    }
})

Document.prototype.querySelector = function querySelector(selectors){   //没有匹配到就返回null
    return null
}; lokiVm.safefunction(Document.prototype.querySelector);


/**
 * ★ documentElement 必须是一个【真元素】(<html>)。
 *   之前这里是个裸对象: 没有 tagName / nodeType, 也不在 HTMLElement 原型链上。
 *   指纹脚本一读 documentElement.tagName 就是 undefined,
 *   getComputedStyle(document.documentElement) 也拿不到东西。
 */
var HTMLHtmlElement = function HTMLHtmlElement(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(HTMLHtmlElement);
Object.defineProperties(HTMLHtmlElement.prototype,{
    [Symbol.toStringTag]: { value: "HTMLHtmlElement", configurable:true }
});
HTMLHtmlElement.prototype.__proto__ = HTMLElement.prototype;

lokiVm.memory.documentElement = (function(){
    var html = {};
    html.__proto__ = HTMLHtmlElement.prototype;
    html.tagName = 'HTML';
    html.nodeName = 'HTML';
    html.localName = 'html';
    html.nodeType = 1;
    // ⚠️ 这两个值【取决于你在冒充哪个页面】, 不存在唯一正确答案:
    //    · 真实 about:blank 上 textContent 是 ''、innerHTML 是 '<head></head><body></body>'
    //    · 但很多目标假定自己跑在一个【有内容的真实页面】上, 会拿它们的真值做分支
    //      (实测: 目标脚本在 textContent 为空串时可能进入异常分支 —— 空串是假值)
    //    所以默认给一个非空占位(保持框架原有行为), 需要精确模拟空白页的 target
    //    自己用 lokiVm.memory.documentText / documentHTML 覆盖成 ''。
    html.textContent = lokiVm.memory.documentText !== undefined
        ? lokiVm.memory.documentText : 'documentElement textContent placeholder';
    html.innerHTML = lokiVm.memory.documentHTML !== undefined
        ? lokiVm.memory.documentHTML : '<head></head><body></body>';
    html.lang = '';
    html.clientWidth  = window.innerWidth  || 0;
    html.clientHeight = window.innerHeight || 0;
    html.scrollWidth  = html.clientWidth;
    html.scrollHeight = html.clientHeight;
    html.style = cSSStyleDeclaration;
    html.getAttribute = function getAttribute(){ return null }; lokiVm.safefunction(html.getAttribute);
    html.setAttribute = function setAttribute(){}; lokiVm.safefunction(html.setAttribute);
    return html;
})();
Document.prototype.documentElement = lokiVm.memory.documentElement;
// Document.prototype.documentElement = element
// Document.prototype.documentElement = function documentElement(){
//     return {textContent:{lenght:2383}}
// }; lokiVm.safefunction(Document.prototype.documentElement);

Document.prototype.hasFocus = function hasFocus(){   // 这里真是情况下也返回false吗？

    return false;
}; lokiVm.safefunction(Document.prototype.hasFocus);

Document.prototype.characterSet = 'UTF-8'

Document.prototype.exitFullscreen = function exitFullscreen(){
}; lokiVm.safefunction(Document.prototype.exitFullscreen);

Document.prototype.__proto__ = Node.prototype;

var HTMLDocument = function HTMLDocument(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(HTMLDocument)
Object.defineProperties(HTMLDocument.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLDocument",
        configurable:true
    }
})
HTMLDocument.prototype.__proto__ = Document.prototype

// HTMLDocument.prototype.createElement = function(arg){
//     if(arg + '' == 'canvas'){
//         return canvas
//     }
// }


document = {};
document.__proto__ = HTMLDocument.prototype

document.getElementsByName = function getElementsByName(name){
    // 没有解析器, 只能给空集合; 至少不能返回 undefined 让调用方 `.length` 直接炸。
    return [];
};lokiVm.safefunction(document.getElementsByName);
document.getElementsByTagName = function getElementsByTagName(name){
    var n = String(name).toLowerCase();
    if(n == 'base'){return []};
    var factory = lokiVm.memory.htmlelements[n];
    // 未知标签在真实浏览器里返回空 HTMLCollection; 之前这里会抛
    // "lokiVm.memory.htmlelements[name] is not a function"。
    if(!factory){return []};
    return [factory()];                                                    // 占位实现; 传了 initialDom 的 target 会被 InitialDom 覆盖
};lokiVm.safefunction(document.getElementsByTagName);
// ★ document.write / writeln / close / open —— loki 原来**完全没有这几个**。
//   真实 Chrome 的 Document.prototype 上有 63 个方法, 少一个就是一处可查的破绽
//   (实测脚本初始化阶段会对一批方法做 toString 原生性校验，缺失会导致与浏览器行为分叉)。
//   这里不做真实的文档写入 —— 没有解析器, 而且指纹脚本用它们只是 typeof / toString。
//   ★ 必须挂在 Document.prototype 上, 不能挂 document 实例:
//     真实浏览器里它们在原型链**第 2 层**(Document.prototype), 而挂实例上会被
//     收口层挪到 HTMLDocument.prototype —— 也就是第 1 层, 一查宿主深度就露馅。
Document.prototype.write = function write(){
    return undefined;
};lokiVm.safefunction(Document.prototype.write);
Document.prototype.writeln = function writeln(){
    return undefined;
};lokiVm.safefunction(Document.prototype.writeln);
Document.prototype.open = function open(){
    return document;
};lokiVm.safefunction(Document.prototype.open);
Document.prototype.close = function close(){
    return undefined;
};lokiVm.safefunction(Document.prototype.close);
Document.prototype.clear = function clear(){
    return undefined;
};lokiVm.safefunction(Document.prototype.clear);

document.getElementsByClassName = function getElementsByClassName(name){
};lokiVm.safefunction(document.getElementsByClassName);

document.getSelection = window.getSelection;

document.currentScript = null;   // 在原型下，但是原型的不能被访问
// document.documentElement = ""
document.hidden = false;
document.visibilityState = "visible";
/**
 * ★ document.body 之前是【字面量 true】—— 一个 Boolean。
 *   `typeof document.body` 得到 "boolean" 而不是 "object",
 *   document.body.appendChild 直接 TypeError, getComputedStyle(document.body) 也没法用。
 *   指纹采集几乎必然要往 body 上挂节点, 这是最致命的一处。
 */
document.body = lokiVm.memory.htmlelements['body']();
document.head = head;
document.wasDiscarded = false;


// document.head = lokiVm.proxy({});
// document.body = lokiVm.memory.htmlelements["body"]();
// ⚠️ cookie 由 target 配置或运行时参数注入，通用框架只保留空默认值:
//    确保不同目标之间不会互相污染初始会话状态。
//    改成由使用方注入(lokiVm.memory.cookie), 默认空串(与 about:blank 一致)。
// document.cookie 是 **cookie jar**, 不是一个字符串槽。
//
// 原来是个普通数据属性, 于是每次赋值都把整串覆盖掉 —— 脚本连写两个 cookie,
// 只有最后一个活下来。当页面脚本连续写入多个 cookie 时，
// (按 name=value 分别维护在内存 cookie jar 中),
// 少交任何一个服务端都不放行, 而 VM 跑完不会有任何报错。
(function(){
    var jar = new Map();

    function put(str){
        var s = String(str);
        var semi = s.indexOf(';');
        var pair = semi === -1 ? s : s.slice(0, semi);
        var attrs = semi === -1 ? '' : s.slice(semi + 1);
        var eq = pair.indexOf('=');
        if (eq <= 0) return;
        var name = pair.slice(0, eq).trim();
        var value = pair.slice(eq + 1).trim();

        // 过期即删除, 与浏览器一致
        var maxAge = /(?:^|;)\s*max-age\s*=\s*(-?\d+)/i.exec(attrs);
        if (maxAge && Number(maxAge[1]) <= 0) { jar.delete(name); return; }
        var exp = /(?:^|;)\s*expires\s*=\s*([^;]+)/i.exec(attrs);
        if (exp) {
            var t = Date.parse(exp[1]);
            if (!isNaN(t) && t <= Date.now()) { jar.delete(name); return; }
        }
        jar.set(name, value);
        // 写入计数: 排查时很有用 —— 与浏览器侧 --fp-trace-cookie 的次数直接可比,
        // 次数差得多就说明 VM 在某处提前收工了。
        lokiVm.memory.cookieWrites = (lokiVm.memory.cookieWrites || 0) + 1;
    }

    String(lokiVm.memory.cookie || '').split(';').forEach(function(c){ if (c.trim()) put(c.trim()); });

    Object.defineProperty(document, 'cookie', {
        configurable: true,
        enumerable: true,
        get: function(){
            var out = [];
            jar.forEach(function(v, k){ out.push(k + '=' + v); });
            return out.join('; ');
        },
        set: function(v){ put(v); }
    });
})();

document.referrer = location?.href || "";

// document.getElementsByTagName = function getElementsByTagName(name_){
//     return lokiVm.proxy({});
// }; lokiVm.safefunction(document.getElementsByTagName);

// ★ 原实现有三处问题:
//   1. 查不到时返回 **undefined**, 真实浏览器返回 **null**。
//      `x === null` / `typeof x` 的判断会因此走错分支(而且不报错)。
//   2. 通用框架不硬编码任何站点专属 ID 或静态返回值；
//      所有目标差异均通过外部配置或运行时注入完成。
//      需要这类特判的, 由 target 通过 lokiVm.memory.elementByIdOverrides 提供。
//   3. 保持无副作用查询，找不到时按 DOM 规范返回 null。
lokiVm.memory.elementByIdOverrides = lokiVm.memory.elementByIdOverrides || {};
document.getElementById = function getElementById(id) {
    var key = String(id);
    var ov = lokiVm.memory.elementByIdOverrides[key];
    if (ov !== undefined) return (typeof ov === 'function') ? ov() : ov;
    // id 现在是原型存取器, 没有 id 的元素会返回空串 —— 空串不能拿来匹配,
    // 否则 getElementById('') 会返回第一个无 id 的元素(真实浏览器返回 null)。
    if (key === '') return null;
    var ele = lokiVm.memory.RunElementList.filter(function(t){ return t.id == key; })[0];
    return ele === undefined ? null : ele;
}; lokiVm.safefunction(document.getElementById);


// 还需要再确认
document.createElement = function createElement(tagName) {
    var tagname = tagName.toLowerCase() + "";
    var ele;
    if (lokiVm.memory.htmlelements[tagname] == undefined) {
        console.log('i dont find this element: ', tagname)
        ele = lokiVm.proxy(new class createElement { });
    } else {
        // ele = lokiVm.proxy(lokiVm.memory.htmlelements[tagname]());
        ele = lokiVm.memory.htmlelements[tagname]();

    }
    lokiVm.memory.RunElementList.push(ele);
    return ele;
}; lokiVm.safefunction(document.createElement);

// document.addEventListener = function addEventListener(type, listener, options, useCapture){
//     console.log('addEventListener=>', type)
// };lokiVm.safefunction(document.addEventListener)


/**
 * ★ 真实 Chrome 里 document 的【自有属性只有 location 一个】, 其余全在
 *   HTMLDocument.prototype / Document.prototype 上。
 *   之前这里所有方法都是直接挂在 document 实例上的, 一数就是十几个, 对不上。
 *
 *   ⚠️ 注意这里能安全地"挪到原型"是因为 HTMLDocument.prototype 是【专属原型】。
 *      不要写成 Object.getPrototypeOf(document) 然后往上挪 —— 如果某个环境里
 *      document 的原型恰好是 Object.prototype, 那一挪就污染了所有对象
 *      (实测踩过: 会把 iframe 与 <a> 两条采集直接打塌)。
 */
/**
 * 抽成函数是因为后面加载的桩(DocumentURL / InitialDom …)还会往 document 上挂东西,
 * 那些也必须挪到原型上去 —— 所有桩加载完之后要再调一次。
 */
lokiVm.hoistDocumentProps = function hoistDocumentProps(){
    Object.getOwnPropertyNames(document).forEach(function(n){
        if (n === 'location') return;
        try {
            var d = Object.getOwnPropertyDescriptor(document, n);
            if (!d || !d.configurable) return;
            // ⚠️ 原型上已经有同名的时候要【覆盖】, 不能只 delete 实例那份。
            //   后加载的桩往 document 上重新定义某个方法, 就是为了覆盖旧实现;
            //   只删不覆盖 = 新实现被静默丢弃, 旧的写死版本继续生效。
            //   (实测踩过: InitialDom 里那个按真实文档树工作的 getElementsByTagName
            //    被丢掉了, 旧版恒返回一个现造的元素, script 数量 2 变 1。)
            var exist = Object.getOwnPropertyDescriptor(HTMLDocument.prototype, n);
            if (!exist || exist.configurable) {
                Object.defineProperty(HTMLDocument.prototype, n, d);
            }
            delete document[n];
        } catch(e){}
    });
    if (!Object.getOwnPropertyDescriptor(document, 'location')) {
        Object.defineProperty(document, 'location', {
            get: function(){ return typeof location !== 'undefined' ? location : null; },
            set: function(){},
            enumerable: true, configurable: false
        });
    }
};
lokiVm.hoistDocumentProps();

document = lokiVm.proxy(document);
