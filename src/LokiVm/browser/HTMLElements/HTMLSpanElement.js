/**
 *  HTMLElement/HTMLSpanElement.js
 */

// var CSSStyleDeclaration = function CSSStyleDeclaration(){
//     throw new TypeError("Illegal constructor");
// };lokiVm.safefunction(CSSStyleDeclaration);
// Object.defineProperties(CSSStyleDeclaration.prototype,{
//     [Symbol.toStringTag]: {
//         value: "CSSStyleDeclaration",
//         configurable:true
//     }
// })

// var cssd = {};

// cssd.__proto__ = CSSStyleDeclaration.prototype;
// cssd = lokiVm.proxy(cssd);


var HTMLSpanElement = function HTMLSpanElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLSpanElement);
Object.defineProperties(HTMLSpanElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLSpanElement",
        configurable:true
    }
})

HTMLSpanElement.prototype.__proto__ = HTMLElement.prototype;

// var body = lokiVm.proxy(class body{});

lokiVm.memory.htmlelements['span'] = function(){
    // var span = new(function(){});
    var span = {};
    Object.defineProperties(span, {
        offsetHeight:{
            get: function(){
                var font = span.style.fontFamily
                if(font == "monospace"){
                    return 83
                }else if(font == "sans-serif"){
                    return 100
                }else if(font == "serif"){
                    return 100
                }
            },
            set: function(args){
            }
        },
        offsetWidth:{
            get: function(){
                var font = span.style.fontFamily
                if(font == "monospace"){
                    return 562
                }else if(font == "sans-serif"){
                    return 668
                }else if(font == "serif"){
                    return 624
                }
            },
            set: function(args){
            }
        }
    })

    span.style = cSSStyleDeclaration;
    span.__proto__ = HTMLSpanElement.prototype;

    return lokiVm.proxy(span);
};