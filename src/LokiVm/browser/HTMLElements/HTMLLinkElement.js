/**
 * HTMLElements/HTMLLinkElement.js
 */


var HTMLLinkElement =function HTMLLinkElement()  {//构造函数
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(HTMLLinkElement);

Object.defineProperties(HTMLLinkElement.prototype , {
    [Symbol.toStringTag]: {
        value: "HTMLLinkElement",
        configurable: true
    }
});


lokiVm.memory.htmlelements["link"] = function(){
    var link =  new (function(){});
    /////////////////////////////////////////////
    link.relList = lokiVm.memory.htmlelements["DOMTokenList"]();
    link.setAttribute = function setAttribute(k,v){
        this[k] = v;
    }; lokiVm.safefunction(link.setAttribute);
    /////////////////////////////////////////////
    link.__proto__ = HTMLLinkElement.prototype;
    return lokiVm.proxy(link);
}
