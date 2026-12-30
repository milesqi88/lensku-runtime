/**
 *  PerformanceTiming.js
 */

var PerformanceTiming = function PerformanceTiming(){

};lokiVm.safefunction(PerformanceTiming);
Object.defineProperties(PerformanceTiming.prototype,{
    [Symbol.toStringTag]: {
        value: "PerformanceTiming",
        configurable:true
    }
})

PerformanceTiming.prototype.secureConnectionStart = 0;



var performanceTiming = {};
performanceTiming.__proto__ = PerformanceTiming.prototype;
performanceTiming = lokiVm.proxy(performanceTiming);
PerformanceTiming = lokiVm.proxy(PerformanceTiming);
