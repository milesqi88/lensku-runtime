/**
 *  HTMLElements/HTMLHeadElement.js
 */

var HTMLHeadElement = function HTMLHeadElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLHeadElement);
Object.defineProperties(HTMLHeadElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLHeadElement",
        configurable:true
    }
})

HTMLHeadElement.prototype.__proto__ = HTMLElement.prototype;

var head = {};
head.__proto__ = HTMLHeadElement.prototype
// 和 body 一样的老毛病: 之前没有 tagName / nodeName / nodeType,
// document.head.tagName 是 undefined —— 遍历 document.all 时也会露出来。
head.tagName = "HEAD";
head.nodeName = "HEAD";
head.localName = "head";
head.nodeType = 1;
head.children = [];
head.childNodes = [];
head = lokiVm.proxy(head);

// 注册进元素工厂, 让 document.createElement("head") 也能拿到
lokiVm.memory.htmlelements["head"] = function(){ return head; };

