/**
 * Selection.js
 */

var Selection = function Selection(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Selection);
Object.defineProperties(Selection.prototype,{
    [Symbol.toStringTag]: {
        value: "Selection",
        configurable:true
    }
})


var selection = {}

selection.__proto__ = Selection.prototype
selection = lokiVm.proxy(selection)