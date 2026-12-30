/**
 * MimeTypeArray.js
 */

lokiVm.memory.MimeTypeArray = {}

var MimeTypeArray =function MimeTypeArray(){
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(MimeTypeArray);

lokiVm.memory.MimeTypeArray.iterator = function values(){ return lokiVm.memory.arrayLikeIterator.call(this); }; lokiVm.safefunction(lokiVm.memory.MimeTypeArray.iterator);

Object.defineProperties(MimeTypeArray.prototype , {
    [Symbol.toStringTag]: {
        value: "MimeTypeArray",
        configurable: true
    },
    [Symbol.iterator]: {
        value: lokiVm.memory.MimeTypeArray.iterator,
        configurable: true
    }
});

// ★ length 也必须在【原型】上(真实浏览器如此)。写成实例自有属性会让
//    Object.getOwnPropertyNames(navigator.plugins) 多出一个 "length", 直接露馅。
lokiVm.memory.MimeTypeArray.store = new WeakMap();
Object.defineProperty(MimeTypeArray.prototype, 'length', {
    get: function(){
        var d = lokiVm.memory.MimeTypeArray.store.get(this);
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
MimeTypeArray.prototype.item = function item(index){
    var v = this[index];
    return v === undefined ? null : v;
}; lokiVm.safefunction(MimeTypeArray.prototype.item);

MimeTypeArray.prototype.namedItem = function namedItem(key){
    var v = this[key];
    return v === undefined ? null : v;
}; lokiVm.safefunction(MimeTypeArray.prototype.namedItem);

//////////////////////////////////////////////////////


//依赖注入
// ⚠️ 原本这里直接往 navigator 上赋值(navigator.mimeTypes = ...), 会在 navigator 上留下
//    自有属性 —— 真实 Chrome 的 navigator 自有属性个数是 0, 全在 Navigator.prototype 上。
//    现在改成建到 lokiVm.memory.MimeTypeArray._, 由 Navigator.prototype 的 getter 取。
//    (中间变量也不再用 var, 避免 plugin_ / mimeType_ 泄漏成 window 的全局属性。)
lokiVm.memory.MimeTypeArray._ = (function(){
    var mimeTypes = {};
    var count = 0;
    var plugins = (lokiVm.memory.PluginArray && lokiVm.memory.PluginArray._) || {};
    var plen = plugins.length || 0;
    for (var pindex = 0; pindex < plen; pindex++) {                                 // 遍历所有的插件
        var onePlugin = plugins[pindex];
        if (!onePlugin) continue;
        for (var mindex = 0; mindex < (onePlugin.length || 0); mindex++) {          // 遍历每个插件里的每个 mimeType
            var oneMime = onePlugin[mindex];
            if (!oneMime) continue;
            if (mimeTypes[oneMime.type] === undefined) {                            // 还不包含这个类型
                lokiVm.memory.defineCollectionItem(mimeTypes, count, oneMime);
                lokiVm.memory.defineCollectionItem(mimeTypes, oneMime.type, oneMime);
                count++;
            }
        }
    }
    mimeTypes.__proto__ = MimeTypeArray.prototype;
    lokiVm.memory.MimeTypeArray.store.set(mimeTypes, { length: count });
    return lokiVm.proxy(mimeTypes);
})();

// 兼容老写法: 仍然导出一个全局 mimeTypeArray(会被 ZFinalize 从 window 自有属性里隐藏)
var mimeTypeArray = lokiVm.memory.MimeTypeArray._;

// ★ constructor 要排在【最后】(见 Plugin.js 的说明)。
;(function(){
    var C = MimeTypeArray.prototype.constructor;
    try { delete MimeTypeArray.prototype.constructor;
          Object.defineProperty(MimeTypeArray.prototype, 'constructor', { value: C, writable: true, enumerable: false, configurable: true }); } catch(e){}
})();
