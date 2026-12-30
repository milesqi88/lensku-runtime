/**
 * Window.js
 */


window = this;

// 创建大window构造函数，来引出相应的原型
var Window = function Window() {
    throw new TypeError("Illegal constructor")  // 真正的大Window不能被new，所以这里报错，但是堆栈会被检测
}; lokiVm.safefunction(Window);

// 给原型加个名字
Object.defineProperties(Window.prototype, {
    [Symbol.toStringTag]: {
        value: "Window",
        configurable: true
    }
})

// 组成原型链
Window.prototype.__proto__ = WindowProperties.prototype
//把大window的原型直接当做小window的原型
window.__proto__ = Window.prototype;

// 原型里面的其他方法与属性

// ★ 只删掉 showModalDialog。
//   实测真实 Chrome 149 的 `for (var k in window)` 里:
//     有 PERSISTENT / TEMPORARY(已废弃的 FileSystem 配额常量, 至今还留着)
//     没有 showModalDialog(2015 年就移除了)
//   ⚠️ 我一开始把三个一起删了 —— 理由是 profile 的 window-descriptors.json 里没有它们。
//      那个判断是错的: 那份描述符只覆盖 window 的**自有**属性, 而这三个在
//      Window.prototype 上, 本来就不在里面。删完 for...in 从 243 掉到 240 才发现。
Window.prototype.PERSISTENT = 1;
Window.prototype.TEMPORARY = 1;

/**
 * 下面都是实例里才有的方法，通过小window添加
 * 按规范在 Window 原型与实例上提供基础方法
 * 每一个方法都要保护
 */

window.setTimeout = function setTimeout(x,d){
    // typeof(x) == "function"?x():undefined;
    // typeof(x) == "string"?eval(x):undefined;

    return 0

}; lokiVm.safefunction(window.setTimeout);

window.open = function open() {
}; lokiVm.safefunction(window.open);  

window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance(){
}; lokiVm.safefunction(window.SpeechSynthesisUtterance);  


/**
 * ★ Element 构造器由 Element.js 定义，此处避免空壳覆盖原型链。
 *   把 browser/Element.js 里那个**真的** Element 整个盖掉了(Window.js 在它之后加载)。
 *   后果:
 *     Element.prototype.getAttribute / setAttribute / hasAttribute   全部 undefined
 *     任何 `el instanceof Element`                                    恒为 false
 *     往 Element.prototype 上补的东西                                 全落在空壳上, 没人看得见
 *   Element.js 已经定义好了, 这里什么都不该做。
 */

window.webkitRTCPeerConnection = function webkitRTCPeerConnection(){
};lokiVm.safefunction(window.webkitRTCPeerConnection)

/**
 * ★ window.chrome 之前写成 `class chrome{}` —— 那是个【函数】,
 *   typeof window.chrome === "function"。真实 Chrome 里它是个【对象】:
 *   about:blank 上自有属性正好是 loadTimes / csi / app。
 *   Chromium 环境下 window.chrome 为对象且包含 loadTimes / csi / app。
 */
window.chrome = {
    loadTimes: function loadTimes(){ return null; },
    csi:       function csi(){ return null; },
    app:       {}
};
lokiVm.safefunction(window.chrome.loadTimes);
lokiVm.safefunction(window.chrome.csi);
window.DeviceOrientationEvent = function DeviceOrientationEvent(){
};lokiVm.safefunction(window.DeviceOrientationEvent);

window.clearTimeout = function(){
}; lokiVm.safefunction(window.clearTimeout);

window.frames = window;
window.onload = e => { };
window.length = 0;
window.onfocus = null;
window.fetch = function fetch(){
}; lokiVm.safefunction(window.fetch);
/////////////////////////////////


window.PerformanceTiming = PerformanceTiming;

window.PointerEvent = function PointerEvent(){             // hasOwnProperty('getCoalescedEvents')  应该为true
                                                //                getMatchedCSSRules    应该 true
};lokiVm.safefunction(window.PointerEvent);                 // PerformanceServerTiming  已经加上了

                                                            //window: isSecureContext  已经加
                                                                    //PerformanceTiming: secureConnectionStart 已加
                                                                    // DOMTokenList.has replace  true

window.MediaStreamTrack = function MediaStreamTrack(){
};lokiVm.safefunction(window.MediaStreamTrack);
window.DeviceMotionEvent = function DeviceMotionEvent(){
};lokiVm.safefunction(window.DeviceMotionEvent);

window.PerformanceServerTiming = function PerformanceServerTiming(){
};lokiVm.safefunction(window.PerformanceServerTiming);

window.isSecureContext = function isSecureContext(){
};lokiVm.safefunction(window.isSecureContext);

window.getSelection = function getSelection(){
    return selection;
};lokiVm.safefunction(window.getSelection);


window.setInterval = function setInterval(code, delay){
    var function_name = code.toString().match(/function .*\(\)/g)[0].replace('function ', '')

    // eval(function_name)
    lokiVm.memory.intervalFunction.push(function_name);
    lokiVm.memory.interval.push(99319);
    return 99319;

};lokiVm.safefunction(window.setInterval);

window.clearInterval = function clearInterval(){
    // lokiVm.memory.interval.push(99319);
    return undefined;

};lokiVm.safefunction(window.clearInterval);


// ⚠️ tmp_data / $_ts / eval_js 是早年调 eval 时留下的全局, 同样会被计入 window 自有属性。
//    需要的话在使用方的注入层里自己加, 不要留在框架默认环境里。
// window.eval = function eval(data){
//     window.tmp_data = window.$_ts;
//     window.eval_js=data;
// };lokiVm.safefunction(window.eval);
// window={
//     $_ts:[],
//     eval_js:'',
//     eval:function(data){
//         // console.log('eval: ', data);
//         tmp_data = window.$_ts;
//         window.eval_js=data;
//         return {
//             toString:function(){
//                 return window.eval_js
//             }
//         }
//     }

// }





window.DOMParser = function DOMParser(arg){
};lokiVm.safefunction(window.DOMParser);

// 保持 window 全局纯净，不注入任何特定站点的自定义全局变量。
// 任何目标私有全局均应通过 targets/<target>/stubs/*.js 注入。
// 避免污染 window 自有属性计数。
// 需要的话在 target 的补桩里自己加。



window.alert = function alert(arguments){
    console.log(arguments)
};lokiVm.safefunction(window.alert)



// window.attachEvent = function attachEvent(){
// };lokiVm.safefunction(window.attachEvent)


window.onmessage = null;
// window.top = function top(){
// };lokiVm.safefunction(window.top);
// ⚠️ 窗口尺寸同样是【机器相关】的量(窗口大小/缩放/显示器都会影响), 由 profile 注入。
lokiVm.memory.windowMetrics = Object.assign({
    innerWidth: 1920, innerHeight: 1080,
    outerWidth: 1920, outerHeight: 1080,
    devicePixelRatio: 1,
    screenX: 0, screenY: 0, screenLeft: 0, screenTop: 0
}, lokiVm.memory.windowMetrics || {});
Object.keys(lokiVm.memory.windowMetrics).forEach(function(k){
    try {
        Object.defineProperty(window, k, {
            get: function(){ return lokiVm.memory.windowMetrics[k]; },
            enumerable: true, configurable: true
        });
    } catch(e){}
});
// ⚠️ window.qfm 同为调试残留, 已删除。
window.name = '';
window.indexedDB = iDBFactory;
// window.myHasOwnProperty = window.hasOwnProperty;
// window.hasOwnProperty = function(arg){
//     console.log('hasOwnProperty: ',this, arg)
//     return this.myHasOwnProperty(arg)
// }

window.Image = lokiVm.proxy(class Image{});             // 这里需要好好看下，有单独定义的Image
// window.origin 由当前 location.origin 惰性推导，不再硬编码。
//    改为由 location 推导; location 在 Window.js 之后才加载, 所以用 getter 惰性求值。
//    注意 about:blank / data: 之类的不透明来源, origin 是【字符串 "null"】而不是 null。
Object.defineProperty(window, 'origin', {
    get: function origin(){
        try {
            if (typeof location !== 'undefined' && location && location.origin) return location.origin;
        } catch(e){}
        return "null";
    },
    enumerable: true, configurable: true
});
// window.parent / top / self / frames / opener 的拓扑统一在 ZFinalize.js 里收口
// (真实顶层页面: window === self === parent === top === frames, opener === null)

// ⚠️ 这里原本有一串调试残留: window.a/b/c/d/e/f/g/h/i/j/k/gg/l/m/n。
//    它们是【真的会被数到的】—— 指纹脚本要比对 Object.getOwnPropertyNames(window).length
//    和 Object.keys(window).length, 凭空多出 15 个单字母全局, 直接暴露补环境。已全部删除。

window.Buffer = undefined;

/**
 * ★ 框架里之前【完全没有 window.getComputedStyle】。
 *   前端脚本常通过 window.getComputedStyle 读取与枚举计算样式，
 *   缺了它要么直接抛异常, 要么被使用方随手补一个 `{}` —— 都会暴露。
 *   实例由 CSSStyleDeclaration.js 的工厂产出, 带 Blink 的短横线具名属性语义。
 */
window.getComputedStyle = function getComputedStyle(element, pseudoElt){
    return lokiVm.memory.newCSSStyleDeclaration();
}; lokiVm.safefunction(window.getComputedStyle);

window.matchMedia = function matchMedia(query){
    return {
        matches: false,
        media: String(query),
        onchange: null,
        addListener: function addListener(){},
        removeListener: function removeListener(){},
        addEventListener: function addEventListener(){},
        removeEventListener: function removeEventListener(){},
        dispatchEvent: function dispatchEvent(){ return false; }
    };
}; lokiVm.safefunction(window.matchMedia);

/**
 * 加代理
 */

Window = lokiVm.proxy(Window);
window = lokiVm.proxy(window);

window.top = window;
window.self = window;






