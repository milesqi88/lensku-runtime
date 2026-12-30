/**
 * HTMLElements/HTMLScriptElement.js
 */


var HTMLScriptElement = function HTMLScriptElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLScriptElement);
Object.defineProperties(HTMLScriptElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLScriptElement",
        configurable:true
    }
})

HTMLScriptElement.prototype.__proto__ = HTMLElement.prototype

// 还有除了div以外的其他标签，都统一放到memory中，到时候document创建的时候，直接去memory中找，
lokiVm.memory.htmlelements["script"] = function(){
    var script =  new (function(){});
    /////////////////////////////////////////////
    script.onload = null;
    // 这里原本挂了个实例自有的 setAttribute(只写属性、不进 __attrs__)。
    // 真实 Chrome 里 setAttribute 只在 Element.prototype 上, 元素实例没有这个自有属性
    // —— 而且它遮住原型那份之后, 配套的 getAttribute 就读不到值了。
    /////////////////////////////////////////////
    script.__proto__ = HTMLScriptElement.prototype;
    return lokiVm.proxy(script);
}
