/**
 * Plugin.js
 */

lokiVm.memory.Plugin = {}

var Plugin = function Plugin(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Plugin);


// ★ 类数组集合的迭代器。之前这里返回 undefined —— `for...of` 会抛
//    "Result of the Symbol.iterator method is not an object", 是个很扎眼的补环境特征。
//    真实浏览器里 PluginArray / MimeTypeArray / Plugin 都是可迭代的。
lokiVm.memory.arrayLikeIterator = lokiVm.memory.arrayLikeIterator || function(){
    var self = this, i = 0;
    var it = {
        next: function next(){
            return i < self.length ? { value: self[i++], done: false } : { value: undefined, done: true };
        }
    };
    lokiVm.safefunction(it.next);
    it[Symbol.iterator] = function(){ return it; };
    return it;
};
/**
 * ★ 描述符必须对。真实浏览器里这些集合的索引项与具名项是
 *      {value, writable:false, enumerable:true, configurable:true}
 *   而 Object.defineProperty(o, k, {value:v}) 的默认值是三个全 false ——
 *   写法一省事, 描述符就错了。指纹脚本会逐项算 6 位描述符签名, 错了就露馅,
 *   而且是【静默】的: 集合能用、值也对, 只是某个特征位翻了面。
 */
lokiVm.memory.defineCollectionItem = lokiVm.memory.defineCollectionItem || function(obj, key, value){
    Object.defineProperty(obj, key, { value: value, writable: false, enumerable: true, configurable: true });
};

lokiVm.memory.Plugin.iterator = function values(){ return lokiVm.memory.arrayLikeIterator.call(this); };  lokiVm.safefunction(lokiVm.memory.Plugin.iterator);



Object.defineProperties(Plugin.prototype,{
    [Symbol.toStringTag]: {
        value: "Plugin",
        configurable:true
    },
    [Symbol.iterator]: {
        value: lokiVm.memory.Plugin.iterator,
        configurable:true
    }
})
/////////////
/**
 * ★ 真实浏览器里, 这些数据字段在【原型】上是 accessor, 实例自有属性只有索引和具名键。
 *   之前的写法把值直接写成实例的自有属性, 于是:
 *       Object.getOwnPropertyNames(plugin)
 *         loki   → ["0","1","description","filename","name","application/pdf","text/pdf","length"]
 *         Chrome → ["0","1","application/pdf","text/pdf"]
 *   指纹脚本会数/列这些自有属性, 多出几个就露馅。
 *   改成 WeakMap 存值 + 原型 accessor: 自有属性干净了, 而且直接访问
 *   `Plugin.prototype.name` 仍然按真实浏览器的行为抛 Illegal invocation。
 */

lokiVm.memory.Plugin = lokiVm.memory.Plugin || {};
lokiVm.memory.Plugin.store = new WeakMap();
["name", "filename", "description", "length"].forEach(function(k){
    Object.defineProperty(Plugin.prototype, k, {
        get: function(){
            var d = lokiVm.memory.Plugin.store.get(this);
            if (!d) throw new TypeError("Illegal invocation");
            return d[k];
        }, enumerable: true, configurable: true
    });
});

// ★ Web IDL 规定 item()/namedItem() 的返回类型是【可空】的(Plugin? / MimeType?),
//    取不到时必须返回 null —— 不是 undefined。
//    `return this[index]` 这种写法在越界时给的是 undefined, 而真实浏览器给 null。
//    按 Web IDL 规范，越界索引（如 navigator.plugins.item(4294967296)）必须返回 null 而非 undefined，
//    收到 undefined 而不是 null 就把该特征位判成 0。差别只有这一个值, 却整位翻面。
Plugin.prototype.item = function item(index){
    var v = this[index];
    return v === undefined ? null : v;
}; lokiVm.safefunction(Plugin.prototype.item);


Plugin.prototype.namedItem = function namedItem(key){
    var v = this[key];
    return v === undefined ? null : v;
}; lokiVm.safefunction(Plugin.prototype.namedItem);



///////////////////////
lokiVm.memory.Plugin.new = function(data){
    var plugin = {};

    var mimeCount = 0;
    if(data !== undefined){
        if(data.MimeTypes != undefined){
            for(let mtindex = 0; mtindex < data.MimeTypes.length; mtindex++){
                var mimeTypeData = data.MimeTypes[mtindex];
                var mimeType = lokiVm.memory.MimeType.new(mimeTypeData, plugin)
                lokiVm.memory.defineCollectionItem(plugin, mtindex, mimeType);
                lokiVm.memory.defineCollectionItem(plugin, mimeType.type, mimeType);
                
            }
            mimeCount = data.MimeTypes.length;
        };
    }
    plugin.__proto__ = Plugin.prototype;
    lokiVm.memory.Plugin.store.set(plugin, data === undefined ? {} : {
        description: data.description, filename: data.filename,
        name: data.name, length: mimeCount
    });

    return plugin
}

// ★ 顺序也要对: Object.getOwnPropertyNames(原型) 的顺序在真实浏览器里是固定的,
//    指纹脚本会把它当特征。实测 Chrome:
//      Plugin.prototype        name,filename,description,length,item,namedItem,constructor
//      PluginArray.prototype   length,item,namedItem,refresh,constructor
//      MimeType.prototype      type,suffixes,description,enabledPlugin,constructor
//    注意 constructor 在【最后】—— 而 JS 里函数的 .prototype 天生就带 constructor(排第一),
//    所以要先删掉、等其它属性都定义完再补回去。
;(function(){
    var C = Plugin.prototype.constructor;
    try { delete Plugin.prototype.constructor;
          Object.defineProperty(Plugin.prototype, 'constructor', { value: C, writable: true, enumerable: false, configurable: true }); } catch(e){}
})();
