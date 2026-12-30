/**
 * tools/vm_memory.js
 */

var lokiVm = {};
lokiVm.memory = {
    config: {
        print: false,
        proxy: false,
        hasOwnPropertyDebug:true,
        // 把框架自身泄漏到全局的内部实例变量(cSSStyleDeclaration/element/canvas/ctx/...)
        // 从 Object.getOwnPropertyNames(window) / Object.keys(window) 里隐藏。
        // 指纹脚本会数 window 的自有属性个数, 这些残留会直接暴露补环境。见 ZFinalize.js。
        hideInternals: true
    }
};
lokiVm.memory.htmlelements = {};
lokiVm.memory.child = [];
// 已被插入文档的节点。iframe.contentWindow 在插入前必须是 null、插入后才是 Window,
// 由 Node.prototype.appendChild / removeChild 维护。
lokiVm.memory.appendedNodes = [];
lokiVm.memory.divChild = [];
lokiVm.memory.bodyChild = [];

lokiVm.memory.interval = [];
lokiVm.memory.intervalFunction = []
lokiVm.memory.listeners = {};
lokiVm.memory.PluginArray = {};
lokiVm.memory.RunElementList = [];

lokiVm.memory.a = {}
