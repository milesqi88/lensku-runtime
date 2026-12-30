/**
 * MimeType.js
 */

lokiVm.memory.MimeType = {}

var MimeType = function MimeType(){
    throw new TypeError("Illegal constructor");                    //非法的构造函数
};lokiVm.safefunction(MimeType);

Object.defineProperties(MimeType.prototype,{
    [Symbol.toStringTag]: {
        value: "MimeType",
        configurable:true
    }
})

/**
 * ★ 真实浏览器里, 这些数据字段在【原型】上是 accessor, 实例自有属性只有索引和具名键。
 *   之前的写法把值直接写成实例的自有属性, 于是:
 *       Object.getOwnPropertyNames(plugin)
 *         loki   → ["0","1","description","filename","name","application/pdf","text/pdf","length"]
 *         Chrome → ["0","1","application/pdf","text/pdf"]
 *   指纹脚本会数/列这些自有属性, 多出几个就露馅。
 *   改成 WeakMap 存值 + 原型 accessor: 自有属性干净了, 而且直接访问
 *   `MimeType.prototype.name` 仍然按真实浏览器的行为抛 Illegal invocation。
 */

lokiVm.memory.MimeType = lokiVm.memory.MimeType || {};
lokiVm.memory.MimeType.store = new WeakMap();
["type", "suffixes", "description", "enabledPlugin"].forEach(function(k){
    Object.defineProperty(MimeType.prototype, k, {
        get: function(){
            var d = lokiVm.memory.MimeType.store.get(this);
            if (!d) throw new TypeError("Illegal invocation");
            return d[k];
        }, enumerable: true, configurable: true
    });
});

lokiVm.memory.MimeType.new = function(data, initPlugin){
    var mimetype = {};
    
    mimetype.__proto__ = MimeType.prototype;
    lokiVm.memory.MimeType.store.set(mimetype, data === undefined ? {} : {
        description: data.description, suffixes: data.suffixes,
        type: data.type, enabledPlugin: initPlugin
    });
    return mimetype
}

// ★ 顺序也要对: Object.getOwnPropertyNames(原型) 的顺序在真实浏览器里是固定的,
//    指纹脚本会把它当特征。实测 Chrome:
//      Plugin.prototype        name,filename,description,length,item,namedItem,constructor
//      PluginArray.prototype   length,item,namedItem,refresh,constructor
//      MimeType.prototype      type,suffixes,description,enabledPlugin,constructor
//    注意 constructor 在【最后】—— 而 JS 里函数的 .prototype 天生就带 constructor(排第一),
//    所以要先删掉、等其它属性都定义完再补回去。
;(function(){
    var C = MimeType.prototype.constructor;
    try { delete MimeType.prototype.constructor;
          Object.defineProperty(MimeType.prototype, 'constructor', { value: C, writable: true, enumerable: false, configurable: true }); } catch(e){}
})();
