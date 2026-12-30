/**
 *  Element.js
 */


var Element = function Element(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(Element)

Object.defineProperties(Element.prototype,{
    [Symbol.toStringTag]: {
        value: "Element",
        configurable:true
    }
})


Element.prototype.getElementsByTagName = function getElementsByTagName(tagName){
    
    return htmlCollection;
};lokiVm.safefunction(Element.prototype.getElementsByTagName);

Element.prototype.getAttributeNames = function getAttributeNames(attributeNames){
    return lokiVm.proxy([]);
};lokiVm.safefunction(Element.prototype.getAttributeNames);

/**
 * ★ 属性存取: 之前只有 getAttribute(而且恒返回 null), 连 setAttribute 都没有。
 *
 *   代价比看上去大得多: 指纹脚本采集 canvas 前几乎都要先定尺寸 ——
 *       canvas.setAttribute("width", 300)   或   canvas.width = 300
 *   setAttribute 不存在就是 TypeError, 而这类脚本的派发器往往把整段包在 try/catch 里,
 *   异常被吞掉 → canvas 字段直接变空 → 后面所有字节位移。
 *   实测就栽在这: toDataURL 明明能返回正确结果, 却根本没被调用到。
 *
 *   实现成【真的存取】而不是空桩: 写进去要能读出来, 且与元素上的同名属性联动
 *   (width/height 这类 reflected attribute 在真实 DOM 里本来就是双向的)。
 */
// ★ 属性表记在 WeakMap 里 —— 真实 Chrome 里元素的自有属性个数是 0,
//   往实例上挂 __attrs__ 一查 Object.getOwnPropertyNames(el) 就露馅。
lokiVm.memory.__attrMap__ = lokiVm.memory.__attrMap__ || new WeakMap();
function __attrsOf(el, create){
    var m = lokiVm.memory.__attrMap__, a;
    try { a = m.get(el); } catch (e) { return null; }
    if (!a && create) { a = {}; try { m.set(el, a); } catch (e) { return null; } }
    return a || null;
}

/**
 * ★ id 是 Element.prototype 上的【可写反射属性】。
 *   旧实现里 div/span 工厂给实例定义了一个只有 getter 的 id, 赋值静默失败:
 *       var d = document.createElement('div'); d.id = 'x';
 *       d.id            → undefined
 *       getElementById('x') → null
 *   真实浏览器里 id 存在属性表里, 实例自有属性仍然是 0; 这里统一做成原型存取器,
 *   读写都落到 __attrsOf 的 WeakMap, 与 getAttribute('id') 同源。
 */
var __idGet = function () {
    var a = __attrsOf(this, false);
    return a && a.id !== undefined ? a.id : '';
};
var __idSet = function (v) {
    var a = __attrsOf(this, true);
    if (a) a.id = String(v);
};
try { Object.defineProperty(__idGet, 'name', { value: 'get id', configurable: true }); } catch (e) { }
try { Object.defineProperty(__idSet, 'name', { value: 'set id', configurable: true }); } catch (e) { }
lokiVm.safefunction(__idGet);
lokiVm.safefunction(__idSet);
Object.defineProperty(Element.prototype, 'id', {
    get: __idGet,
    set: __idSet,
    enumerable: true,
    configurable: true
});

Element.prototype.setAttribute = function setAttribute(name, value){
    var n = String(name);
    var attrs = __attrsOf(this, true);
    if (!attrs) return;
    attrs[n] = String(value);
    if (n === 'width' || n === 'height') { try { this[n] = parseInt(value, 10) || 0; } catch (e) { } }
    else { try { if (typeof this[n] !== 'function') this[n] = String(value); } catch (e) { } }
};lokiVm.safefunction(Element.prototype.setAttribute);

/**
 * ★ 回落到实例自有属性: 很多元素桩是在**构造时直接写属性**的
 *   (HTMLMetaElement 的 meta.content、HTMLScriptElement 的 script.type/src …),
 *   从没走过 setAttribute, 所以 __attrs__ 是空的。只查 __attrs__ 的话
 *   getAttribute('r') 一律返回 null —— 许多脚本依赖自定义属性（如 <script data-init='1'>）
 *   挑出自己那几个标签的, 返回 null 等于整段逻辑被跳过。
 *
 * 只认**自有的、值是原始类型的**属性: 原型上的方法和访问器不是属性,
 * 认了会让 getAttribute('nodeType') 之类返回值, 真实浏览器里那是 null。
 */
Element.prototype.getAttribute = function getAttribute(name){
    var n = String(name);
    var attrs = __attrsOf(this, false);
    if (attrs && Object.prototype.hasOwnProperty.call(attrs, n)) return attrs[n];
    try { if (n === 'width' || n === 'height') return this[n] !== undefined ? String(this[n]) : null; } catch (e) { }
    try {
        if (Object.prototype.hasOwnProperty.call(this, n)) {
            var v = this[n];
            var t = typeof v;
            if (t === 'string' || t === 'number' || t === 'boolean') return String(v);
        }
    } catch (e) { }
    return null;
};lokiVm.safefunction(Element.prototype.getAttribute);

Element.prototype.hasAttribute = function hasAttribute(name){
    return this.getAttribute(name) !== null;
};lokiVm.safefunction(Element.prototype.hasAttribute);

Element.prototype.removeAttribute = function removeAttribute(name){
    var attrs = __attrsOf(this, false);
    if (attrs) delete attrs[String(name)];
};lokiVm.safefunction(Element.prototype.removeAttribute);


Element.prototype.__proto__ = Node.prototype;

var element = {}
element.__proto__ = Element.prototype
element = lokiVm.proxy(element)
