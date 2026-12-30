/**
 * HTMLElements/DOMTokenList.js
 */

var DOMTokenList =function DOMTokenList()  {//构造函数
    throw new TypeError("Illegal constructor");
};  lokiVm.safefunction(DOMTokenList);
Object.defineProperties(DOMTokenList.prototype , {
    [Symbol.toStringTag]: {
        value: "DOMTokenList",
        configurable: true
    }
});

DOMTokenList.prototype.replace = function replace(oldToken, newToken){
};lokiVm.safefunction(DOMTokenList.prototype.replace);


// 除了没有原型链以为，构造的结构也不像
lokiVm.memory.htmlelements["DOMTokenList"] = function(){
    var dOMTokenList =  new (function(){});
    /////////////////////////////////////////////

    /////////////////////////////////////////////
    dOMTokenList.__proto__ = DOMTokenList.prototype;
    return lokiVm.proxy(dOMTokenList);
}
