var fs = require('fs');
//框架工具模块
var vmtools = require('./tools/tools.node.js');
var htmlelements = require('./browser/HTMLElements/htmlelements.node.js');
var loader = require('./loader.js');

/**
 * @param {object} config
 *   常规开关: proxy / print / hasOwnPropertyDebug / hideInternals
 *   数据来源(两个独立的轴, 见 loader.js):
 *     profile —— 浏览器画像(profiles/<name>/), 绑定浏览器构建+本机硬件
 *     target  —— 站点适配层(targets/<name>/), 绑定目标站点
 *   例: LokiVm.run({ profile: '_example', target: '_example', proxy: false })
 */
function run(config, func_text) {
    var code = "";
    config = config || {};

    // profile / target 是数据来源, 不是 config 开关, 单独摘出去
    var data = loader.build(config);

    //引入框架工具代码
    code += vmtools.GetCode() + "\r\n";

    //引入用户框架配置
    for(var item in config) {
        if (item === 'profile' || item === 'target' || item === 'locationData' || item === 'cookie') continue;
        // 原来是字符串拼接(`=` + 值), 只有布尔能正确工作 —— 字符串会变成裸标识符导致
        // ReferenceError。改用 JSON.stringify, 任意类型都安全。
        code += "lokiVm.memory.config." + item + "=" + JSON.stringify(config[item]) + ";\r\n";
    }

    // profile/target 的数据必须排在浏览器桩【之前】—— 各个桩会读 lokiVm.memory.*
    code += data.prelude;
    // code += func_text + ";\r\n";

    // ★ 文件之间必须插 `;` —— 这一类 bug 已经踩到第三次:
    //   若上一个文件以 `x = lokiVm.proxy(y)`(无分号)结尾, 下一个文件以 `(function(){…})()`
    //   开头, JS 的自动分号插入不会生效, 两行会被解析成 `lokiVm.proxy(y)(function…)`,
    //   报 "lokiVm.proxy(...) is not a function"。空语句 `;` 是安全的分隔符。
    //引入浏览器相关
    code += fs.readFileSync(`${__dirname}/browser/CSSStyleDeclaration.js`) + "\r\n;\r\n";

    code += fs.readFileSync(`${__dirname}/browser/EventTarget.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Node.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Element.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/HTMLElement.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/NetworkInformation.js`) + "\r\n;\r\n";



    code += fs.readFileSync(`${__dirname}/browser/WindowProperties.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Other.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/PerformanceEntry.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/PerformanceTiming.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Performance.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Selection.js`) + "\r\n;\r\n";

    code += fs.readFileSync(`${__dirname}/browser/IDBFactory.js`) + "\r\n;\r\n";
    // 必须排在 WindowAlign 之前: 否则它会先补一个空构造器占位, 之后就没人再补方法了
    // 真正能解析的 URL, 必须排在 Worker.js(它有个只存 href 的兜底实现)和 HTMLAnchorElement 之前
    code += fs.readFileSync(`${__dirname}/browser/URL.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/MutationObserver.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Crypto.js`) + "\r\n;\r\n";
    // 安全上下文接口(caches / serviceWorker / mediaDevices …), 必须在 WindowAlign 之前
    code += fs.readFileSync(`${__dirname}/browser/SecureContextAPIs.js`) + "\r\n;\r\n";
    // 必须排在 WindowAlign 之前, 否则会被补成"有名字没方法"的空占位
    code += fs.readFileSync(`${__dirname}/browser/Worker.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Window.js`) + "\r\n;\r\n";
    // 真正的定时器队列, 必须排在 Window.js 之后(覆盖它的空实现)
    code += fs.readFileSync(`${__dirname}/browser/Timers.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Location.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Navigator.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/History.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Screen.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Storage.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Image.js`) + "\r\n;\r\n";


    code += fs.readFileSync(`${__dirname}/browser/ScreenOrientation.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/SourceBuffer.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/XMLHttpRequest.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/OfflineAudioContext.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/SVGGraphicsElement.js`) + "\r\n;\r\n";

    code += fs.readFileSync(`${__dirname}/browser/MimeType.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/Plugin.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/PluginArray.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/MimeTypeArray.js`) + "\r\n;\r\n";
    code += htmlelements.GetCode() + "\r\n";
    // 补全 CanvasRenderingContext2D 的接口面(框架原本缺 25 个方法/13 个属性)
    code += fs.readFileSync(`${__dirname}/browser/Canvas2DComplete.js`) + "\r\n;\r\n";


    code += fs.readFileSync(`${__dirname}/browser/Document.js`) + "\r\n;\r\n";
    // document 的文档身份属性(URL/baseURI/domain/doctype/scripts…), 必须在 Document.js 之后
    code += fs.readFileSync(`${__dirname}/browser/DocumentURL.js`) + "\r\n;\r\n";
    // document.all 的 [[IsHTMLDDA]](需 --allow-natives-syntax); 要在 Document.js 之后
    code += fs.readFileSync(`${__dirname}/browser/DocumentAll.js`) + "\r\n;\r\n";
    // 元素身份三件套(tagName/nodeName/nodeType): 要在 InitialDom 之前
    code += fs.readFileSync(`${__dirname}/browser/ElementIdentity.js`) + "\r\n;\r\n";
    // 节点之间的关系(parentElement/ownerDocument/兄弟/子元素)
    code += fs.readFileSync(`${__dirname}/browser/NodeTree.js`) + "\r\n;\r\n";
    // 要用到 NodeTree 的 domTree/appendedNodes, 所以排在它之后
    code += fs.readFileSync(`${__dirname}/browser/XPath.js`) + "\r\n;\r\n";
    // 页面自带的元素(<meta>/<script>…): 必须在 Document 与全部 HTMLElements 之后
    code += fs.readFileSync(`${__dirname}/browser/InitialDom.js`) + "\r\n;\r\n";
    // Error().stack 整形(默认关, 加载 profile 时由 loader 打开)
    code += fs.readFileSync(`${__dirname}/browser/ErrorStack.js`) + "\r\n;\r\n";
    // 给匿名桩函数补名字并重新原生伪装(真实浏览器里没有无名的原生函数)
    // 必须排在 WindowAlign 之前: 让它只修描述符, 不去覆盖取值
    code += fs.readFileSync(`${__dirname}/browser/WindowFlags.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/SealNames.js`) + "\r\n;\r\n";
    // 按 profile 对齐 window 自有属性(名单 + 描述符签名)。要在所有通用桩之后、收口层之前。
    code += fs.readFileSync(`${__dirname}/browser/WindowAlign.js`) + "\r\n;\r\n";
    // 收口层: 窗口拓扑 + 隐藏框架自身泄漏的内部全局。必须放在所有通用桩之后。
    // 必须在 WindowAlign 之后: 它补齐的名字也要一起修 length
    code += fs.readFileSync(`${__dirname}/browser/FnArity.js`) + "\r\n;\r\n";
    code += fs.readFileSync(`${__dirname}/browser/ZFinalize.js`) + "\r\n;\r\n";
    // 必须在 FnArity 之后(包装器的 length 从原函数取)、ZFinalize 之后
    // (它替换过的 Object.keys 之类也要一起整形)
    code += fs.readFileSync(`${__dirname}/browser/NativeShape.js`) + "\r\n;\r\n";
    // 站点独有的补桩放最后, 允许覆盖通用行为
    if (data.postlude) code += data.postlude + "\r\n";
    if (func_text) code += func_text + ";\r\n";

    // 生成代码末尾不插入无条件断点，调试断点由调用方按需控制。
    // 避免在 --inspect-brk 调试模式下被框架末尾中断。
    // 每跑一个目标都会在末尾停住。调试断点应由调用方自己下。

    return code;
}

module.exports = {
    run
}