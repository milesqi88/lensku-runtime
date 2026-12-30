/**
 *  Performance.js
 */

var Performance = function Performance(){

};lokiVm.safefunction(Performance);
Object.defineProperties(Performance.prototype,{
    [Symbol.toStringTag]: {
        value: "Performance",
        configurable:true
    }
})

Performance.prototype.getEntriesByName = function getEntriesByName(){
};lokiVm.safefunction(Performance.prototype.getEntriesByName);

Performance.prototype.timeOrigin = new Date().getTime();

Performance.prototype.timing = performanceTiming;

Performance.prototype.now = function now(){
    return Date.now() - Performance.prototype.timeOrigin;
};lokiVm.safefunction(Performance.prototype.now);

/**
 * ★ performance.memory —— Chrome 私有、非标准, 所以 Node 里根本没有,
 *   而指纹脚本恰恰爱用它(它是少数几个能区分真 Chrome 与补环境的量之一)。
 *   典型检测方式如 parseInt(performance.memory.jsHeapSizeLimit / 1048576)，
 *   缺了它三道守卫(typeof === "object" / !== undefined /
 *   typeof .jsHeapSizeLimit === "number")第一道就过不去, 直接落默认值 0。
 *
 *   结构与 Chrome 一致: memory 是 Performance.prototype 上的 accessor(enumerable);
 *   返回值 [object MemoryInfo], 【自有属性为空】, 三个字段都在其原型上。
 *
 *   ⚠️ 数值是【机器相关】的(V8 堆上限按物理内存算, 换机器/换 Chrome 版本就变),
 *      必须从目标浏览器现读后喂进来, 不要抄常数:
 *        lokiVm.memory.performanceMemory = { jsHeapSizeLimit: ..., totalJSHeapSize: ..., usedJSHeapSize: ... }
 */
var MemoryInfo = function MemoryInfo(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(MemoryInfo);
Object.defineProperties(MemoryInfo.prototype,{
    [Symbol.toStringTag]: { value: "MemoryInfo", configurable:true }
});
['totalJSHeapSize','usedJSHeapSize','jsHeapSizeLimit'].forEach(function(k){
    Object.defineProperty(MemoryInfo.prototype, k, {
        get: function(){ return (lokiVm.memory.performanceMemory || {})[k]; },
        enumerable: true, configurable: true
    });
});
lokiVm.memory.memoryInfo = Object.create(MemoryInfo.prototype);   // 自有属性为空, 与 Chrome 一致

Object.defineProperty(Performance.prototype, 'memory', {
    get: function memory(){
        // 没喂数据就不要凭空造一个 —— 宁可 undefined(像非 Chrome 内核), 也别给个假的空对象
        return lokiVm.memory.performanceMemory ? lokiVm.memory.memoryInfo : undefined;
    },
    enumerable: true, configurable: true
});

Performance.prototype.__proto__ = EventTarget.prototype;


var performance = {};
performance.__proto__ = Performance.prototype;
performance = lokiVm.proxy(performance);
Performance = lokiVm.proxy(Performance);
