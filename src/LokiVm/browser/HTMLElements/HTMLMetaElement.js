/**
 * HTMLElements/HTMLMetaElement.js
 */


 var HTMLMetaElement =function HTMLMetaElement()  {//构造函数
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(HTMLMetaElement);

Object.defineProperties(HTMLMetaElement.prototype , {
    [Symbol.toStringTag]: {
        value: "HTMLMetaElement",
        configurable: true
    }
});

HTMLMetaElement.prototype.__proto__ = HTMLElement.prototype

/**
 * ★ content 是 HTMLMetaElement.prototype 上的可写反射属性。
 *   meta.content 走原型属性存取器，不再依赖外部全局变量，
 *   确保在任意 target 下 `document.createElement('meta')` 均安全返回空串
 *   直接抛 `ReferenceError: meta_str is not defined`。
 *   现在和 id 一样走 __attrsOf, 值由 InitialDom / setAttribute 提供。
 */
var __metaContentGet = function () {
    var a = __attrsOf(this, false);
    return a && a.content !== undefined ? a.content : '';
};
var __metaContentSet = function (v) {
    var a = __attrsOf(this, true);
    if (a) a.content = String(v);
};
try { Object.defineProperty(__metaContentGet, 'name', { value: 'get content', configurable: true }); } catch (e) { }
try { Object.defineProperty(__metaContentSet, 'name', { value: 'set content', configurable: true }); } catch (e) { }
lokiVm.safefunction(__metaContentGet);
lokiVm.safefunction(__metaContentSet);
Object.defineProperty(HTMLMetaElement.prototype, 'content', {
    get: __metaContentGet,
    set: __metaContentSet,
    enumerable: true,
    configurable: true
});

lokiVm.memory.htmlelements["meta"] = function(){
    var meta =  new (function(){});
    meta.__proto__ = HTMLMetaElement.prototype;
    return lokiVm.proxy(meta);
};
