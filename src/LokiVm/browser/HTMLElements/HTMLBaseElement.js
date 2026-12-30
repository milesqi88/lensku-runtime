/**
 * HTMLElements/HTMLBaseElement.js
 */


// 这里先不做
// var DOMTokenList =function DOMTokenList()  {//构造函数
//     throw new TypeError("Illegal constructor");
// };  lokiVm.safefunction(DOMTokenList);
// Object.defineProperties(DOMTokenList.prototype , {
//     [Symbol.toStringTag]: {
//         value: "DOMTokenList",
//         configurable: true
//     }
// });



// 除了没有原型链以为，构造的结构也不像
lokiVm.memory.htmlelements["base"] = function(){
    var base =  new (function(){});
    /////////////////////////////////////////////

    /////////////////////////////////////////////
    // dOMTokenList.__proto__ = DOMTokenList.prototype;
    return;
}
