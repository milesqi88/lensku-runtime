/**
 *  HTMLElements/HTMLCollection.js
 */

var HTMLCollection = function HTMLCollection(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLCollection);
Object.defineProperties(HTMLCollection.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLCollection",
        configurable:true
    }
})

var htmlCollection = {}
htmlCollection.__proto__ = HTMLCollection.prototype

htmlCollection = lokiVm.proxy(htmlCollection);
