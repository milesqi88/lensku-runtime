/**
 * Navigator.js
 *
 * 改了三件事(都是实测 Chrome 后对齐的):
 *
 *  ★ 1. navigator 的自有属性个数必须是 0 —— 所有属性都在 Navigator.prototype 上,
 *        而且是 accessor。之前这里用 for-in 把原型上的值【逐个拷到实例上】,
 *        于是 Object.getOwnPropertyNames(navigator).length 是几十个,
 *        真实 Chrome 是 0; navigator.hasOwnProperty('userAgent') 也因此反了。
 *        正确做法: getter 里判断 this 是不是那个 navigator 实例, 不是就抛
 *        "Illegal invocation" —— 既保住 own = 0, 又保留了直接访问
 *        Navigator.prototype.userAgent 要报错的真实行为。
 *
 *  ★ 2. languages 必须是【本 realm 的数组】而且 frozen。
 *        补环境常从宿主(JSON 快照)拿数组塞进 vm, 那样:
 *          Object.prototype.toString.call(langs) → "[object Array]"          ← 表现一致
 *          langs.constructor.name                → "Array"                   ← 表现一致
 *          Object.getPrototypeOf(langs) === Array.prototype → false          ← 露馅
 *        若直接传入宿主 realm 数组，getPrototypeOf(langs) === Array.prototype 会为 false。这里统一在 vm 内重建并 freeze。
 *
 *  ★ 3. 站点数据不进框架。UA / platform / language 之类全部走
 *        lokiVm.memory.navigatorData 由使用方注入, 这里只留一份中性默认值。
 *        (原代码原型里写 Windows + Chrome/86、实例里写 macOS + Chrome/96, 自相矛盾。)
 */

lokiVm.memory.navigator = {}

var Navigator = function Navigator(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(Navigator);
Object.defineProperties(Navigator.prototype,{
    [Symbol.toStringTag]: {
        value: "Navigator",
        configurable:true
    }
})

// 中性默认值 —— 使用方应当用目标浏览器现读的值覆盖 lokiVm.memory.navigatorData
lokiVm.memory.navigatorData = Object.assign({
    appCodeName: "Mozilla",
    appName: "Netscape",
    appVersion: "5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    userAgent:  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    platform: "Win32",
    product: "Gecko",
    productSub: "20030107",
    vendor: "Google Inc.",
    vendorSub: "",
    language: "zh-CN",
    languages: ["zh-CN"],
    cookieEnabled: true,
    onLine: true,
    webdriver: false,            // WebDriver 规范标志位
    doNotTrack: null,            // ★ Chrome 是 null, 不是 {} 也不是 undefined
    hardwareConcurrency: 8,
    maxTouchPoints: 0,
    pdfViewerEnabled: true
}, lokiVm.memory.navigatorData || {});

var navigator = {}
navigator.__proto__ = Navigator.prototype
lokiVm.memory.navigatorRaw = navigator;      // 给下面的 Illegal invocation 守卫用

// ★ languages 在本 realm 内重建并冻结
lokiVm.memory.navigatorLanguages = (function(){
    var src = lokiVm.memory.navigatorData.languages || [];
    var out = [];
    for (var i = 0; i < src.length; i++) out.push(String(src[i]));
    return Object.freeze(out);
})();

// 数据字段做成原型上的 accessor: 实例 own 保持 0; 直接访问原型则抛 Illegal invocation
(function(){
    function guard(name, read){
        var getter = function(){
            if (this !== lokiVm.memory.navigatorRaw && this !== navigator) {
                throw new TypeError("Illegal invocation");
            }
            return read();
        };
        // ★ accessor 的 getter 也要伪装。
        //   真实浏览器: getOwnPropertyDescriptor(Navigator.prototype,'languages').get
        //     .name      === "get languages"
        //     .toString() === "function get languages() { [native code] }"
        //   匿名 getter 会把整段实现(连 lokiVm.memory.navigatorRaw 都在里面)原样吐出来。
        //   按 Web IDL 规范，原型访问器 getter 的 name 应为 `get <prop>` 并保持原生 toString 形态。
        try { Object.defineProperty(getter, 'name', { value: 'get ' + name, configurable: true }); } catch (e) {}
        lokiVm.safefunction(getter);
        Object.defineProperty(Navigator.prototype, name, {
            get: getter,
            enumerable: true, configurable: true
        });
    }
    for (var k in lokiVm.memory.navigatorData) {
        if (!Object.prototype.hasOwnProperty.call(lokiVm.memory.navigatorData, k)) continue;
        if (k === 'languages') continue;
        // userAgentData 要返回 NavigatorUAData 实例, 不是裸对象
        // (Object.prototype.toString.call 得是 "[object NavigatorUAData]")。
        // makeUAData 定义在 Worker.js 里, 加载顺序在本文件之后 —— getter 是惰性的, 没问题。
        if (k === 'userAgentData') continue;
        (function(key){ guard(key, function(){ return lokiVm.memory.navigatorData[key]; }); })(k);
    }
    guard('languages',  function(){ return lokiVm.memory.navigatorLanguages; });
    if (lokiVm.memory.navigatorData.userAgentData) {
        guard('userAgentData', function(){ return lokiVm.memory.makeUAData(); });
    }
    guard('connection', function(){ return typeof iNetworkInformation !== 'undefined' ? iNetworkInformation : undefined; });
    // plugins / mimeTypes 所在的文件在本文件之后才加载, 所以惰性取
    guard('plugins',    function(){ return typeof pluginArray   !== 'undefined' ? pluginArray   : undefined; });
    guard('mimeTypes',  function(){ return typeof mimeTypeArray !== 'undefined' ? mimeTypeArray : undefined; });
})();

Navigator.prototype.javaEnabled = function javaEnabled(){
    return false;      // Chrome 从 2022 起恒为 false
};lokiVm.safefunction(Navigator.prototype.javaEnabled);

Navigator.prototype.sendBeacon = function sendBeacon(){
    return true;
};lokiVm.safefunction(Navigator.prototype.sendBeacon);

Navigator.prototype.vibrate = function vibrate(){
    return false;
};lokiVm.safefunction(Navigator.prototype.vibrate);

Navigator.prototype.getGamepads = function getGamepads(){
    return [null, null, null, null];
};lokiVm.safefunction(Navigator.prototype.getGamepads);

// ★ 原来返回 `{ then: function(){} }` —— 一个**永远不回调**的假 thenable。
//   任何 `navigator.getBattery().then(cb)` 的 cb 都不会执行, 后续流程就此断掉。
//   真实 Chromium 返回 Promise<BatteryManager>。
//   台式机/无电池设备上 Chrome 的取值: charging=true, chargingTime=0,
//   dischargingTime=Infinity, level=1。走 target 的 memory.batteryData 可覆盖。
lokiVm.memory.batteryData = Object.assign({
    charging: true, chargingTime: 0, dischargingTime: Infinity, level: 1
}, lokiVm.memory.batteryData || {});

var BatteryManager = function BatteryManager(){
    throw new TypeError("Illegal constructor");
}; lokiVm.safefunction(BatteryManager);
BatteryManager.prototype.__proto__ = EventTarget.prototype;
Object.defineProperty(BatteryManager.prototype, Symbol.toStringTag,
    { value: "BatteryManager", configurable: true });
(function(){
    var raw;
    ['charging','chargingTime','dischargingTime','level'].forEach(function(k){
        var getter = function(){
            if (this !== raw) throw new TypeError("Illegal invocation");
            return lokiVm.memory.batteryData[k];
        };
        try { Object.defineProperty(getter, 'name', { value: 'get ' + k, configurable: true }); } catch(e){}
        lokiVm.safefunction(getter);
        Object.defineProperty(BatteryManager.prototype, k,
            { get: getter, enumerable: true, configurable: true });
    });
    ['onchargingchange','onchargingtimechange','ondischargingtimechange','onlevelchange']
        .forEach(function(k){
            Object.defineProperty(BatteryManager.prototype, k,
                { value: null, writable: true, enumerable: true, configurable: true });
        });
    var bm = {}; bm.__proto__ = BatteryManager.prototype; raw = bm;
    lokiVm.memory.batteryManager = bm;
})();

Navigator.prototype.getBattery = function getBattery(){
    return Promise.resolve(lokiVm.memory.batteryManager);
}; lokiVm.safefunction(Navigator.prototype.getBattery);

navigator = lokiVm.proxy(navigator)
