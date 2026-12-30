/**
 * tools/vm_proxy.js
 * 
 * @param {anything} o 
 * @returns proxy
 */

lokiVm.proxy = function(o){
    if(lokiVm.memory.config.proxy == false){return o};
    return new Proxy(o, {
        set: function (target, prop, value) {
            console.log('set: ', target,'||', prop,'||', value);
            
            return Reflect.set(...arguments);
        },
        get: function (target, prop, receiver) {
            console.log("get: ", target,'||', prop,'||', target[prop]);
            // if(prop === 'myHasOwnProperty'){
            // }
            
        
            return target[prop];
        }

    })
};




// Object.prototype.myHasOwnProperty = Object.prototype.hasOwnProperty;
// Object.prototype.hasOwnProperty = function(arg){
//     var result = this.myHasOwnProperty(arg);
//     // var resultFalse = []
//     // var resultTrue = ['getMatchedCSSRules']
//     // if(resultFalse.includes(arg) ){
//     //     result = false;
//     // }
//     // if(resultTrue.includes(arg)){
//     //     result = true;
//     // }
//     console.log('hasOwnProperty: ',this, '||',arg,'||', result)
//     if(lokiVm.memory.config.hasOwnPropertyDebug){
//     }
//     return result;
// }

/**
 * ★ Error 必须是【可用的原生 Error】, 不能是空壳。
 *
 *   必须保留原生 Error 构造与原型链，仅在保留原生行为的基础上封装。原因:
 *     new Error('x').message          → undefined
 *     new Error('x').stack            → undefined / 'Error'
 *     new TypeError('x') instanceof Error → false
 *     Error.prototype.name            → undefined
 *   目标脚本里 `catch(e){ …e.message… }` 的分支全部走错, 而且这是一眼能查的破绽;
 *   调用方在 catch 块读取 e.message / e.stack 时会拿到空值。
 *
 *   现在: 截存原生 Error, 用包装器 new 出**真正的原生实例**, 并保持
 *   Wrapper.prototype === NativeError.prototype —— instanceof / constructor /
 *   name / message / stack 全部与浏览器一致; 只额外做原生性伪装。
 */
// ⚠️ 必须放在 IIFE 里: 截存原生 Error 的变量不能是顶层 var ——
//   顶层 var 会变成 window 的自有属性, 而 NativeShape.js 会把「小写开头、
//   带 .prototype 的函数」换成简写方法包装器; 简写方法不是构造器,
//   于是 `new __NativeError(...)` 会抛 "__NativeError is not a constructor"。
//   （前面的 `lokiVm.proxy = function(){}` 已补分号 —— 这个项目在 ASI 上踩过三次。）
;(function () {
    var NativeError = Error;
    var Wrapped = function Error(message) {
        return new NativeError(message, arguments.length > 1 ? arguments[1] : undefined);
    };
    Wrapped.prototype = NativeError.prototype;
    try {
        Object.defineProperty(NativeError.prototype, 'constructor', {
            value: Wrapped, writable: true, enumerable: false, configurable: true
        });
    } catch (e) { }
    // 复制 V8 的静态成员(captureStackTrace / stackTraceLimit / isError …)
    try {
        Object.getOwnPropertyNames(NativeError).forEach(function (k) {
            if (k === 'length' || k === 'name' || k === 'prototype' || k === 'arguments' || k === 'caller') return;
            var d = Object.getOwnPropertyDescriptor(NativeError, k);
            if (d) Object.defineProperty(Wrapped, k, d);
        });
    } catch (e) { }
    try { Object.defineProperty(Wrapped, 'name', { value: 'Error', configurable: true }); } catch (e) { }
    try { Object.defineProperty(Wrapped, 'length', { value: 1, configurable: true }); } catch (e) { }
    lokiVm.safefunction(Wrapped);

    // 真实 Chrome 里 Error.prototype 没有 stack 这个自有属性 —— stack 是 V8 在
    // 构造实例时由 V8 原生填充 stack，不硬编码静态栈字符串。
    // Error.prototype.stack 都会看到 g.alicdn.com/NoCaptcha —— 跨站指纹泄漏。
    // 栈的整形交给 browser/ErrorStack.js(按 location.href 逐帧重写), 这里不再设值。
    try { delete NativeError.prototype.stack; } catch (e) { }

    Error = Wrapped;
})();





Error = lokiVm.proxy(Error);