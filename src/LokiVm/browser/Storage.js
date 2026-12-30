/**
 * Storage.js
 */

var Storage = function Storage(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Storage);

Object.defineProperties(Storage.prototype,{
    [Symbol.toStringTag]: {
        value: "Storage",
        configurable:true
    }
})

Storage.prototype.length=0;
Storage.prototype.clear=function clear(){
    for(var key of Object.keys(this)){
        delete this[key];
    }

};  lokiVm.safefunction(Storage.prototype.clear);

Storage.prototype.getItem=function getItem(k){
    return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null;
};  lokiVm.safefunction(Storage.prototype.getItem);


Storage.prototype.removeItem=function removeItem(k){
    delete this[k];
};  lokiVm.safefunction(Storage.prototype.removeItem);

Storage.prototype.setItem=function setItem(k,v){
    this[k] = String(v);
};  lokiVm.safefunction(Storage.prototype.setItem);

Storage.prototype.key=function key(index){
    var ks = Object.keys(this);
    return (index >= 0 && index < ks.length) ? ks[index] : null;
};  lokiVm.safefunction(Storage.prototype.key); 


var tmp_length = function length(){
    return Object.keys(this).length
};lokiVm.safefunction(tmp_length)

Storage.prototype.__defineGetter__('length', tmp_length)


var localStorage = {};
if (lokiVm.memory.localStorageData && typeof lokiVm.memory.localStorageData === 'object') {
    Object.assign(localStorage, lokiVm.memory.localStorageData);
}

localStorage.__proto__ = Storage.prototype;

var sessionStorage = {};
if (lokiVm.memory.sessionStorageData && typeof lokiVm.memory.sessionStorageData === 'object') {
    Object.assign(sessionStorage, lokiVm.memory.sessionStorageData);
}
sessionStorage.__proto__ = Storage.prototype;

localStorage = lokiVm.proxy(localStorage);
sessionStorage = lokiVm.proxy(sessionStorage);



