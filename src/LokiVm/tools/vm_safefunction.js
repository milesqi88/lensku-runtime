/**
 * tools/vm_safefuction.js
 */

//主要用来保护伪造的函数 让其更难被识破
;;;;;
(() => {
    "use strict";
    const $toString = Function.toString;
    const myFunction_toString_symbol = Symbol('('.concat('', ')_', (Math.random() + '').toString(36)));
    // ★ 必须是 own property 查找, 不能走原型链。
    //
    //   `this[symbol]` 会沿原型链找。而所有函数都继承自 Function.prototype ——
    //   只要有任何一处给 Function.prototype 挂上了这个符号(SealNames 就干过:
    //   Function.prototype 本身是个 name==="" 的匿名函数, 会被当成"匿名桩"改名),
    //   **每一个函数**的 toString 都会返回那一串, 包括 String.prototype.replace、
    //   eval、console.log 这些真原生函数。
    //
    //   若按原型链查伪装串，原生函数 toString 校验会全部错位，
    //   `function prototype() { [native code] }` —— 于是判定环境异常,
    //   转而进入一个无边界的消耗型死循环(不报错, 只是耗着)。
    const hasOwn = Object.prototype.hasOwnProperty;
    const myToString = function() {
        return (typeof this === 'function' && hasOwn.call(this, myFunction_toString_symbol))
            ? this[myFunction_toString_symbol]
            : $toString.call(this);
    };
    function set_native(func, key, value) {
        Object.defineProperty(func, key, {
            "enumerable": false,
            "configurable": true,
            "writable": true,
            "value": value
        })
    };
    // ★ myToString 自己的 name/length 必须伪装成原生的那一个。
    //   实测 loki 里 Function.prototype.toString.name === "myToString"(真实浏览器是 "toString"),
    //   length === 0 也要对上。这是一行就能查出来的破绽 —— 而且它就长在
    //   "保护 toString" 这个函数自己身上, 灯下黑。
    //   当脚本通过 `Function.prototype.toString` 或原生原型方法做形态检测时，
    //   之类的探测抛异常(loki 241 次 vs 浏览器 34 次), VM 把异常吞掉后走备用路径,
    //   于是少跑了三条 try/catch 形式的探针, 载荷就此不同。
    Object.defineProperty(myToString, 'name',   { value: 'toString', writable: false, enumerable: false, configurable: true });
    Object.defineProperty(myToString, 'length', { value: 0,          writable: false, enumerable: false, configurable: true });
    delete Function.prototype['toString']; //删除原型链上的toString
    set_native(Function.prototype, "toString", myToString); //自己定义个getter方法
    set_native(Function.prototype.toString, myFunction_toString_symbol, "function toString() { [native code] }"); //套个娃 保护一下我们定义的toString 否则就暴露了
    // ★ 框架内部**绝不能**用 Function.prototype.apply / call ——
    //   目标脚本在运行期间可能会改写 Function.prototype.apply / call，
    //   而 ElementIdentity 的元素工厂包装器用的正是 `orig.apply(this, arguments)`,
    //   于是那个时间窗里 document.createElement **返回 undefined**(不报错), 
    //   RunElementList 里混进 undefined, 后面 getElementById 一遍历就抛,
    //   导致内部桩调用被意外劫持或静默返回 undefined。
    //   真实浏览器的 createElement 是原生的, 根本不经过 Function.prototype.apply,
    //   所以走截存的原语才是与浏览器一致的行为。
    this.lokiVm.$apply   = Function.prototype.apply;
    this.lokiVm.$call    = Function.prototype.call;
    this.lokiVm.$reflectApply = (typeof Reflect !== 'undefined') ? Reflect.apply : null;
    /** 框架内部调用: 等价于 fn.apply(thisArg, args), 但不受页面改写影响。
     *  优先 Reflect.apply(加载时截存, 页面改 Function.prototype.apply 影响不到它)。 */
    const $reflectApply = (typeof Reflect !== 'undefined') ? Reflect.apply : null;
    const $apply = Function.prototype.apply;
    this.lokiVm.invoke = function (fn, thisArg, args) {
        if ($reflectApply) return $reflectApply(fn, thisArg, args || []);
        return $apply.call(fn, thisArg, args || []);   // 兜底; 现代引擎走不到这里
    };
    this.lokiVm.safefunction = (func) => {
        set_native(func, myFunction_toString_symbol, `function ${myFunction_toString_symbol,func.name || ''}() { [native code] }`);
    }; //导出函数到globalThis
}).call(this);

