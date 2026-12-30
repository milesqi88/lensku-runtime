/**
 *  PerformanceEntry.js
 */


var PerformanceEntry = function PerformanceEntry(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(PerformanceEntry)

Object.defineProperties(PerformanceEntry.prototype,{
    [Symbol.toStringTag]: {
        value: "PerformanceEntry",
        configurable:true
    }
})

PerformanceEntry = lokiVm.proxy(PerformanceEntry)
