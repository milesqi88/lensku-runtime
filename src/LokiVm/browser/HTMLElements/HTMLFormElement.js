/**
 * HTMLElements/HTMLFormElement.js
 */


var HTMLFormElement =function HTMLFormElement()  {//构造函数
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(HTMLFormElement);

Object.defineProperties(HTMLFormElement.prototype , {
    [Symbol.toStringTag]: {
        value: "HTMLFormElement",
        configurable: true
    }
});


lokiVm.memory.htmlelements["form"] = function(){
    var form =  new (function(){});
    /////////////////////////////////////////////
    // link.relList = lokiVm.memory.htmlelements["DOMTokenList"]();
    // link.setAttribute = function setAttribute(k,v){
    //     this[k] = v;
    // }; lokiVm.safefunction(link.setAttribute);
    /////////////////////////////////////////////
    form.__proto__ = HTMLFormElement.prototype;
    return lokiVm.proxy(form);
}
