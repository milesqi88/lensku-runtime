/**
 * HTMLIFrameElement.js
 *
 * 之前框架里完全没有 iframe —— document.createElement("iframe") 落到
 * "i dont find this element" 分支，返回一个裸 proxy，于是 contentWindow / tagName
 * 全是 undefined。许多客户端脚本会创建 iframe 校验纯净 realm 与原型一致性，必须补上。
 *
 * ★ 关键的 DOM 规范细节:
 *   iframe 在【被插入文档之前】, contentWindow 是 null(不是 undefined);
 *   appendChild 到文档里之后才变成一个 Window。
 *   很多检测就卡在这一条上 —— 补环境如果一上来就给 Window, 直接暴露。
 */

var HTMLIFrameElement = function HTMLIFrameElement() {
    throw new TypeError('Illegal constructor');
}; lokiVm.safefunction(HTMLIFrameElement);

Object.defineProperties(HTMLIFrameElement.prototype, {
    [Symbol.toStringTag]: {
        value: "HTMLIFrameElement",
        configurable: true
    }
});
HTMLIFrameElement.prototype.__proto__ = HTMLElement.prototype;

lokiVm.memory.htmlelements['iframe'] = function () {
    var iframe = {};
    iframe.__proto__ = HTMLIFrameElement.prototype;

    // 该 iframe 自己的 contentWindow(等被插入文档后才对外暴露)
    var cw = {};
    cw.__proto__ = Window.prototype;
    cw.window = cw;
    cw.self = cw;
    cw.top = window;
    cw.parent = window;
    cw.Function = Function;
    cw.Object = Object;
    cw.Array = Array;
    cw.document = document;
    cw.navigator = navigator;
    cw.location = location;
    // cw.constructor 走原型链拿到 Window ——
    // Function.prototype.toString.call(cw.constructor) 必须是
    // 保证 "function Window() { [native code] }" 与浏览器规范形态一致。

    Object.defineProperty(iframe, 'contentWindow', {
        get: function contentWindow() {
            // ★ 未插入文档 → null
            return lokiVm.memory.appendedNodes.indexOf(iframe) >= 0 ? cw : null;
        },
        configurable: true
    });
    Object.defineProperty(iframe, 'contentDocument', {
        get: function contentDocument() {
            return lokiVm.memory.appendedNodes.indexOf(iframe) >= 0 ? document : null;
        },
        configurable: true
    });

    iframe.tagName = 'IFRAME';
    iframe.nodeName = 'IFRAME';
    iframe.localName = 'iframe';
    iframe.nodeType = 1;
    iframe.src = '';
    iframe.width = '';
    iframe.height = '';
    iframe.style = window.getComputedStyle ? window.getComputedStyle(iframe) : cSSStyleDeclaration;

    iframe.setAttribute = function setAttribute(k, v) { iframe[k] = v; }; lokiVm.safefunction(iframe.setAttribute);
    // 实例自有的 getAttribute 已移除 —— Element.prototype 那份现在会回落到自有属性, 等价。

    return iframe;
};
