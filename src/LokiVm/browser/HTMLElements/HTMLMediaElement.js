/**
 *  HTMLElements/HTMLMediaElement.js
 */

var HTMLMediaElement = function HTMLMediaElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLMediaElement);
Object.defineProperties(HTMLMediaElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLMediaElement",
        configurable:true
    }
})

HTMLMediaElement.prototype.__proto__ = HTMLElement.prototype;

// var head = {};
// head.__proto__ = HTMLMediaElement.prototype
// head = lokiVm.proxy(head);

