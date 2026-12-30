/**
 *  HTMLElement.js
 */

var HTMLElement = function HTMLElement(){
    throw new TypeError('Illegal constructor')
}; lokiVm.safefunction(HTMLElement)

Object.defineProperties(HTMLElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLElement",
        configurable:true
    }
})

HTMLElement.prototype.offsetHeight = 240    // 这里只是默认给个值而已，具体的还要根据实际情况确认  后面所有的元素都要继承这个
HTMLElement.prototype.offsetWidth = 200
HTMLElement.prototype.style = cSSStyleDeclaration;

HTMLElement.prototype.__proto__ = Element.prototype