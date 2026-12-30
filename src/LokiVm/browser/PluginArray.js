/**
 * PluginArray.js
 */

var PluginArray =function PluginArray(){
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(PluginArray);

lokiVm.memory.PluginArray.iterator = function values(){ return lokiVm.memory.arrayLikeIterator.call(this); };  lokiVm.safefunction(lokiVm.memory.PluginArray.iterator);

Object.defineProperties(PluginArray.prototype , {
    [Symbol.toStringTag]: {
        value: "PluginArray",
        configurable: true
    },
    [Symbol.iterator]: {
        value: lokiVm.memory.PluginArray.iterator,
        configurable: true
    }
});

// ★ length 也必须在【原型】上(真实浏览器如此)。写成实例自有属性会让
//    Object.getOwnPropertyNames(navigator.plugins) 多出一个 "length", 直接露馅。
lokiVm.memory.PluginArray.store = new WeakMap();
Object.defineProperty(PluginArray.prototype, 'length', {
    get: function(){
        var d = lokiVm.memory.PluginArray.store.get(this);
        if (!d) throw new TypeError("Illegal invocation");
        return d.length;
    }, enumerable: true, configurable: true
});

//////////////////////////////////////////////////////

// ★ Web IDL 规定 item()/namedItem() 的返回类型是【可空】的(Plugin? / MimeType?),
//    取不到时必须返回 null —— 不是 undefined。
//    `return this[index]` 这种写法在越界时给的是 undefined, 而真实浏览器给 null。
//    按 Web IDL 规范，越界索引（如 navigator.plugins.item(4294967296)）必须返回 null 而非 undefined，
//    收到 undefined 而不是 null 就把该特征位判成 0。差别只有这一个值, 却整位翻面。
PluginArray.prototype.item = function item(index){
    var v = this[index];
    return v === undefined ? null : v;
}; lokiVm.safefunction(PluginArray.prototype.item);

PluginArray.prototype.namedItem = function namedItem(key){
    var v = this[key];
    return v === undefined ? null : v;
}; lokiVm.safefunction(PluginArray.prototype.namedItem);

PluginArray.prototype.refresh = function refresh(){
}; lokiVm.safefunction(PluginArray.prototype.refresh);

//////////////////////////////////////////////////////

lokiVm.memory.PluginArray._ = {};
if(lokiVm.memory.PluginArray.temp != undefined){
    // 中间变量不再用 var —— 之前 pluginTemp 会泄漏成 window 的自有属性, 被指纹脚本数进去。
    (function(){
        var list = lokiVm.memory.PluginArray.temp;
        for (var index = 0; index < list.length; index++) {
            var onePlugin = lokiVm.memory.Plugin.new(list[index]);
            lokiVm.memory.defineCollectionItem(lokiVm.memory.PluginArray._, index, onePlugin);
            lokiVm.memory.defineCollectionItem(lokiVm.memory.PluginArray._, onePlugin.name, onePlugin);
        }
        lokiVm.memory.PluginArray.store.set(lokiVm.memory.PluginArray._, { length: list.length });
    })();
}

lokiVm.memory.PluginArray._.__proto__ = PluginArray.prototype;                             //赋原型
if (!lokiVm.memory.PluginArray.store.get(lokiVm.memory.PluginArray._)) {
    lokiVm.memory.PluginArray.store.set(lokiVm.memory.PluginArray._, { length: 0 });
}
lokiVm.memory.PluginArray._ = lokiVm.proxy(lokiVm.memory.PluginArray._);                   //加代理

//依赖注入
// ⚠️ 原本是 `navigator.plugins = ...` —— 会在 navigator 上留下自有属性。
//    真实 Chrome 的 navigator 自有属性个数是 0, 所以改由 Navigator.prototype 的 getter 惰性取。
//    兼容老写法: 这里导出一个全局 pluginArray(会被 ZFinalize 从 window 自有属性里隐藏)。
var pluginArray = lokiVm.memory.PluginArray._;

// ★ constructor 要排在【最后】(见 Plugin.js 的说明)。
;(function(){
    var C = PluginArray.prototype.constructor;
    try { delete PluginArray.prototype.constructor;
          Object.defineProperty(PluginArray.prototype, 'constructor', { value: C, writable: true, enumerable: false, configurable: true }); } catch(e){}
})();
