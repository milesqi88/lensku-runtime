/**
 * Crypto.js —— window.crypto
 *
 * ★ 为什么必须真的实现：
 *   框架原本没有 crypto，于是 WindowAlign 按 profile 的 window 名单把它补成了一个
 *   **空对象 `{}`**（非函数类型的占位就是 `{}`）。表现出来是
 *   `typeof crypto === 'object'` 成立，但 `crypto.randomUUID` 是 undefined，
 *   而且 `Object.getPrototypeOf(crypto)` 是 Object.prototype 而不是 Crypto.prototype。
 *
 *   客户端脚本常通过 `Function.prototype.toString(crypto.randomUUID)` 校验原生函数形态。
 *
 * 随机性：getRandomValues 用 Math.random 填充 —— 冻结垫片会把 Math.random 定住，
 * 这正是双引擎逐字节对比需要的确定性。
 */

var Crypto = function Crypto() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Crypto);

Object.defineProperties(Crypto.prototype, {
    [Symbol.toStringTag]: { value: "Crypto", configurable: true }
});

Crypto.prototype.getRandomValues = function getRandomValues(arr) {
    if (!arr || typeof arr.length !== 'number') {
        throw new TypeError("Failed to execute 'getRandomValues' on 'Crypto': parameter 1 is not of type 'ArrayBufferView'.");
    }
    for (var i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    return arr;
};lokiVm.safefunction(Crypto.prototype.getRandomValues);

Crypto.prototype.randomUUID = function randomUUID() {
    var hex = '0123456789abcdef';
    var s = '';
    for (var i = 0; i < 36; i++) {
        if (i === 8 || i === 13 || i === 18 || i === 23) { s += '-'; continue; }
        if (i === 14) { s += '4'; continue; }
        var v = Math.floor(Math.random() * 16);
        if (i === 19) v = (v & 0x3) | 0x8;
        s += hex[v];
    }
    return s;
};lokiVm.safefunction(Crypto.prototype.randomUUID);

var SubtleCrypto = function SubtleCrypto() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(SubtleCrypto);
Object.defineProperties(SubtleCrypto.prototype, {
    [Symbol.toStringTag]: { value: "SubtleCrypto", configurable: true }
});

var crypto = {};
crypto.__proto__ = Crypto.prototype;
Object.defineProperty(crypto, 'subtle', {
    get: function subtle() {
        var s = {};
        s.__proto__ = SubtleCrypto.prototype;
        return s;
    },
    enumerable: true, configurable: true
});
crypto = lokiVm.proxy(crypto);
