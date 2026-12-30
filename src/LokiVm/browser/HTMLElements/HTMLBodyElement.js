/**
 * HTMLElements/HTMLBodyElement.js
 */

var HTMLBodyElement = function HTMLBodyElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLBodyElement);
Object.defineProperties(HTMLBodyElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLBodyElement",
        configurable:true
    }
})

HTMLBodyElement.prototype.__proto__ = HTMLElement.prototype;

lokiVm.memory.htmlelements["body"] = function(){
    var body =  new (function(){});
    /////////////////////////////////////////////
    // ★ 之前这里没有 tagName / nodeName / nodeType —— document.body.tagName 是 undefined。
    body.tagName = "BODY";
    body.nodeName = "BODY";
    body.localName = "body";
    body.nodeType = 1;
    body.align = "";
    body.clientWidth  = (typeof window !== 'undefined' && window.innerWidth)  || 0;
    body.clientHeight = (typeof window !== 'undefined' && window.innerHeight) || 0;
    body.scrollWidth  = body.clientWidth;
    body.scrollHeight = body.clientHeight;
    body.offsetWidth  = body.clientWidth;
    body.offsetHeight = body.clientHeight;

    // ★ appendChild / removeChild 必须【返回那个子节点】(规范如此), 之前返回 undefined。
    //   同时维护 lokiVm.memory.appendedNodes —— iframe.contentWindow 在插入文档前
    //   必须是 null、插入后才是 Window, 全靠这个列表判定。
    body.appendChild = function appendChild(aChild){
        lokiVm.memory.bodyChild.push(aChild);
        if (aChild && lokiVm.memory.appendedNodes.indexOf(aChild) < 0) {
            lokiVm.memory.appendedNodes.push(aChild);
        }
        return aChild;
    };lokiVm.safefunction(body.appendChild);

    body.removeChild = function removeChild(child){
        var i = lokiVm.memory.bodyChild.indexOf(child);
        if (i >= 0) lokiVm.memory.bodyChild.splice(i, 1); else lokiVm.memory.bodyChild.pop();
        var j = lokiVm.memory.appendedNodes.indexOf(child);
        if (j >= 0) lokiVm.memory.appendedNodes.splice(j, 1);
        return child;
    };lokiVm.safefunction(body.removeChild);

    body.insertBefore = function insertBefore(newNode, referenceNode){
        lokiVm.memory.bodyChild.push(newNode);
        if (newNode && lokiVm.memory.appendedNodes.indexOf(newNode) < 0) {
            lokiVm.memory.appendedNodes.push(newNode);
        }
        return newNode;
    };lokiVm.safefunction(body.insertBefore);

    body.childNodes = lokiVm.memory.bodyChild;


    // 统一复用 Element.prototype.getAttribute，不再在 body 实例上覆盖自有方法。
    // Element.prototype.getAttribute 已能回落到自有属性, 行为是它的超集。
    /////////////////////////////////////////////
    body.__proto__ = HTMLBodyElement.prototype;
    return lokiVm.proxy(body);
}

