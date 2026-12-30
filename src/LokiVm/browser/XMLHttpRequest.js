/**
 *  XMLHttpRequest.js
 */

var XMLHttpRequest = function XMLHttpRequest(){
    // throw new TypeError("Illegal constructor");
};lokiVm.safefunction(XMLHttpRequest);

Object.defineProperties(XMLHttpRequest.prototype,{
    [Symbol.toStringTag]: {
        value: "XMLHttpRequest",
        configurable:true
    }
})

/**
 * ★ 合并两条分支时顺手修好的:
 *   一侧写 `window.xhrResult.push(url)` —— xhrResult 没预先初始化时直接抛;
 *   另一侧写 `window.xhrResult = url`   —— 不会抛, 但只留得下最后一次调用。
 *   改成"惰性建数组再 push": 既不会抛, 又能拿到目标发过的【全部】请求 URL
 *   (当脚本连续发起多个 XHR 请求时，按序记录全部请求便于本地行为对拍)。
 *
 *   顺带去掉了原来的 console.log —— 原生 vm 沙箱默认没有 console,
 *   使用方不注入的话这一行会直接抛, 而它只是调试残留。
 */
XMLHttpRequest.prototype.open = function open(method, url, async){
    (window.xhrResult = window.xhrResult || []).push(url);
    this.__method__ = method;
    this.__url__ = url;
};lokiVm.safefunction(XMLHttpRequest.prototype.open);

XMLHttpRequest.prototype.setRequestHeader = function setRequestHeader(k, v){
    (this.__headers__ = this.__headers__ || {})[k] = v;
};lokiVm.safefunction(XMLHttpRequest.prototype.setRequestHeader);

XMLHttpRequest.prototype.send = function send(body){
    this.__body__ = body;
};lokiVm.safefunction(XMLHttpRequest.prototype.send);

XMLHttpRequest = lokiVm.proxy(XMLHttpRequest);
