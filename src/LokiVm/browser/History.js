/**
 * History.js
 */

var History = function History(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(History);
Object.defineProperties(History.prototype,{
    [Symbol.toStringTag]: {
        value: "History",
        configurable:true
    }
})

// ---- 数据属性 ----
// 实测 loki 原本 history.length 是 undefined, 真实浏览器至少是 1
// (直接打开一个页面是 1; 经过一次导航是 2)。取值走 target 的 memory.historyData。
lokiVm.memory.historyData = Object.assign({
    length: 1,
    scrollRestoration: 'auto',
    state: null
}, lokiVm.memory.historyData || {});

(function(){
    var raw;   // 下面创建的那个实例, 给 Illegal invocation 守卫用
    function acc(name, read, write){
        var getter = function(){
            if (this !== raw && this !== history) throw new TypeError('Illegal invocation');
            return read();
        };
        try { Object.defineProperty(getter, 'name', { value: 'get ' + name, configurable: true }); } catch(e){}
        lokiVm.safefunction(getter);
        var d = { get: getter, enumerable: true, configurable: true };
        if (write) {
            var setter = function(v){
                if (this !== raw && this !== history) throw new TypeError('Illegal invocation');
                write(v);
            };
            try { Object.defineProperty(setter, 'name', { value: 'set ' + name, configurable: true }); } catch(e){}
            lokiVm.safefunction(setter);
            d.set = setter;
        }
        Object.defineProperty(History.prototype, name, d);
    }
    acc('length',           function(){ return lokiVm.memory.historyData.length | 0; });
    acc('state',            function(){ return lokiVm.memory.historyData.state; });
    acc('scrollRestoration',function(){ return String(lokiVm.memory.historyData.scrollRestoration); },
                            function(v){ lokiVm.memory.historyData.scrollRestoration = String(v); });
    lokiVm.memory.__historyBind = function(h){ raw = h; };
})();

// ---- 方法 ----
// 都不做真实导航: 这些在指纹脚本里只被 toString / typeof 检查, 调用了也只是空转。
History.prototype.back    = function back(){    return undefined; }; lokiVm.safefunction(History.prototype.back);
History.prototype.forward = function forward(){ return undefined; }; lokiVm.safefunction(History.prototype.forward);
History.prototype.go      = function go(){      return undefined; }; lokiVm.safefunction(History.prototype.go);
History.prototype.pushState = function pushState(state){
    lokiVm.memory.historyData.state = state;
    lokiVm.memory.historyData.length = (lokiVm.memory.historyData.length | 0) + 1;
    return undefined;
}; lokiVm.safefunction(History.prototype.pushState);
History.prototype.replaceState = function replaceState(state){
    lokiVm.memory.historyData.state = state;
    return undefined;
}; lokiVm.safefunction(History.prototype.replaceState);

var history = {}
history.__proto__ = History.prototype;
lokiVm.memory.__historyBind(history);

history = lokiVm.proxy(history);
