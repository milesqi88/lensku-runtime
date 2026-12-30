/**
 * Location.js
 */

var Location = function Location(){
    throw new TypeError("Illegal constructor")
};lokiVm.safefunction(Location);
Object.defineProperties(Location.prototype,{
    [Symbol.toStringTag]: {
        value: "Location",
        configurable:true
    }
})

var location = {}
location.__proto__ = Location.prototype

// ⚠️ location 字段由 target 配置或运行时 locationData 注入，默认回退到 about:blank:
//    确保不同目标之间互不污染初始 URL 状态。
//    改为由使用方注入 lokiVm.memory.locationData, 默认 about:blank。
//    注意 about:blank 这类不透明来源, origin 是【字符串 "null"】而不是 null。
lokiVm.memory.locationData = Object.assign({
    href: "about:blank",
    origin: "null",
    protocol: "about:",
    host: "",
    hostname: "",
    port: "",
    pathname: "blank",
    search: "",
    hash: ""
}, lokiVm.memory.locationData || {});

location.hash     = lokiVm.memory.locationData.hash;
location.host     = lokiVm.memory.locationData.host;
location.hostname = lokiVm.memory.locationData.hostname;
location.href     = lokiVm.memory.locationData.href;
location.origin   = lokiVm.memory.locationData.origin;
location.pathname = lokiVm.memory.locationData.pathname;
location.port     = lokiVm.memory.locationData.port;
location.protocol = lokiVm.memory.locationData.protocol;
location.search   = lokiVm.memory.locationData.search;



location.toString = function toString(){
    return location.href
};lokiVm.safefunction(location.toString);

////////////////////////////////////////////////////////
// 导航捕获
//
// 页面脚本可通过 location.href / assign / replace 发起导航跳转，相关目标 URL
// (实测形如 ?3jfdxVGGVXFo=<毫秒时间戳>) 既不在 meta 里也不在 $_ts.cd 明文里,
// 是 VM 现算出来的 —— 只能从这里截。
// 少了 replace/assign, VM 的跳转调用会抛在自己的 try/catch 里, 静默丢掉这个参数名。

window.__navigations = [];

var __loki_href = location.href;
Object.defineProperty(location, 'href', {
    configurable: true,
    enumerable: true,
    get: function(){ return __loki_href; },
    set: function(v){ window.__navigations.push({ how: 'href', url: String(v) }); __loki_href = String(v); }
});

location.replace = function replace(url){
    window.__navigations.push({ how: 'replace', url: String(url) });
    __loki_href = String(url);
};lokiVm.safefunction(location.replace);

location.assign = function assign(url){
    window.__navigations.push({ how: 'assign', url: String(url) });
    __loki_href = String(url);
};lokiVm.safefunction(location.assign);

location.reload = function reload(){
    window.__navigations.push({ how: 'reload', url: __loki_href });
};lokiVm.safefunction(location.reload);

location = lokiVm.proxy(location)