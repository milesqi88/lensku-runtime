/**
 * tools/fingerprint-probe.js
 *
 * 一段在【浏览器页面里】执行的采集脚本, capture 与 verify 共用同一份 ——
 * 两边必须用完全一样的探针, 否则"抓的"和"验的"根本不是同一个东西。
 *
 * 只读、不改动页面: 不覆盖任何宿主对象、不包 Proxy、不换 getter。
 * ⚠️ 这条是硬规矩。插桩会改变被观测对象:
 *    实测过两次 —— 在 iframe 实例上换 contentWindow getter 会改变浏览器行为;
 *    把 iframe 包成 Proxy 再 appendChild, 会因为 Web IDL 的 brand check 直接抛
 *    TypeError, 让整段采集静默失败。基准一旦被污染, 后面所有推断都建在沙子上。
 */
'use strict';

module.exports = `
var out = {};

// ---- navigator ----
out.navigator = (function(){
    var n = navigator, o = {};
    ['appCodeName','appName','appVersion','userAgent','platform','product','productSub',
     'vendor','vendorSub','language','cookieEnabled','onLine','webdriver','doNotTrack',
     'hardwareConcurrency','maxTouchPoints','deviceMemory','pdfViewerEnabled'
    ].forEach(function(k){ try { o[k] = n[k]; } catch(e){ o[k] = null; } });
    o.languages = Array.prototype.slice.call(n.languages || []);
    // userAgentData: Worker 里也读得到(WorkerNavigator.userAgentData), 是指纹面的一部分。
    // 采集 NavigatorUAData 字段（含 brands / mobile / platform），供主线程与 Worker 仿真使用。
    try {
        o.userAgentData = n.userAgentData ? {
            brands: (n.userAgentData.brands || []).map(function(b){ return { brand: b.brand, version: b.version }; }),
            mobile: n.userAgentData.mobile,
            platform: n.userAgentData.platform
        } : null;
    } catch(e){ o.userAgentData = null; }
    return o;
})();

// ---- screen / window ----
out.screen = (function(){
    var o = {};
    ['width','height','availWidth','availHeight','availLeft','availTop','colorDepth','pixelDepth']
        .forEach(function(k){ o[k] = screen[k]; });
    try { o.orientationType = screen.orientation && screen.orientation.type; } catch(e){}
    return o;
})();
out.window = (function(){
    var o = {};
    ['innerWidth','innerHeight','outerWidth','outerHeight','devicePixelRatio',
     'screenX','screenY','screenLeft','screenTop'].forEach(function(k){ o[k] = window[k]; });
    return o;
})();

// ---- window 自有属性名单(指纹脚本会数个数) ----
out.windowNames = { own: Object.getOwnPropertyNames(window), keys: Object.keys(window) };
out.documentNames = { own: Object.getOwnPropertyNames(document), keys: Object.keys(document) };
out.navigatorNames = {
    own: Object.getOwnPropertyNames(navigator),
    protoOwn: Object.getOwnPropertyNames(Object.getPrototypeOf(navigator))
};

// ---- window 每个自有属性的【描述符】----
// 指纹脚本会对特定全局名算"属性描述符签名": 6 位 =
//   [hasValue, writable, enumerable, configurable, hasGet, hasSet]
// 例如 data + 不可枚举 = 110100(52), accessor + 可枚举 = 001111(15)。
// 补环境如果只是"把名字补上"而描述符不对, 这一项就会露馅。
out.windowDescriptors = (function(){
    var o = {};
    Object.getOwnPropertyNames(window).forEach(function(n){
        var d;
        try { d = Object.getOwnPropertyDescriptor(window, n); } catch(e){ return; }
        if (!d) return;
        var hasValue = 'value' in d;
        var e = {
            kind: hasValue ? 'data' : 'accessor',
            enumerable: !!d.enumerable,
            configurable: !!d.configurable
        };
        if (hasValue) {
            e.writable = !!d.writable;
            var t; try { t = typeof d.value; } catch(x){ t = 'unknown'; }
            e.valueType = t;
            if (t === 'function') { try { e.fnName = d.value.name; } catch(x){} }
        } else {
            e.hasGet = typeof d.get === 'function';
            e.hasSet = typeof d.set === 'function';
        }
        // 6 位签名, 与指纹脚本的算法一致, 方便直接比对
        e.sig = (hasValue?1:0)*32 + (e.writable?1:0)*16 + (e.enumerable?1:0)*8 +
                (e.configurable?1:0)*4 + (e.hasGet?1:0)*2 + (e.hasSet?1:0);
        o[n] = e;
    });
    return o;
})();

// ---- 计算样式 ----
out.computedStyle = (function(){
    var cs = getComputedStyle(document.body || document.documentElement);
    var values = {}, own = Object.getOwnPropertyNames(cs), names = [];
    own.forEach(function(k){
        if (/^[0-9]+$/.test(k)) return;              // 数字索引单独存 order
        names.push(k);                               // ★ 名单要全: 只记 string 值的会漏掉几个,
        try { values[k] = cs[k]; } catch(e){}        //    自有属性【个数】就对不上了
    });
    var order = [];
    for (var i = 0; i < cs.length; i++) order.push(cs[i]);   // 短横线形态, 有顺序
    return {
        values: values, names: names, order: order,
        ownCount: own.length, keysCount: Object.keys(cs).length,
        protoOwn: Object.getOwnPropertyNames(Object.getPrototypeOf(cs))
    };
})();

// ---- plugins / mimeTypes ----
out.plugins = (function(){
    var pl = navigator.plugins, list = [];
    for (var i = 0; i < pl.length; i++) {
        var p = pl[i], mimes = [];
        for (var j = 0; j < p.length; j++) {
            mimes.push({ type: p[j].type, suffixes: p[j].suffixes, description: p[j].description });
        }
        list.push({ name: p.name, filename: p.filename, description: p.description, MimeTypes: mimes });
    }
    return list;
})();

// ---- performance.memory (Chrome 私有; 机器相关) ----
out.performanceMemory = (function(){
    try {
        var m = performance.memory;
        if (!m) return null;
        return { jsHeapSizeLimit: m.jsHeapSizeLimit, totalJSHeapSize: m.totalJSHeapSize, usedJSHeapSize: m.usedJSHeapSize };
    } catch(e){ return null; }
})();

// ---- WebGL ----
out.webgl = (function(){
    try {
        var c = document.createElement('canvas');
        var gl = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (!gl) return null;
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        return {
            vendor: gl.getParameter(gl.VENDOR),
            renderer: gl.getParameter(gl.RENDERER),
            version: gl.getParameter(gl.VERSION),
            shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
            unmaskedVendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : null,
            unmaskedRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
            extensions: gl.getSupportedExtensions()
        };
    } catch(e){ return null; }
})();

// ---- location（作为 target 的默认值参考，不作为 profile 数据） ----
out.location = { href: location.href, origin: location.origin, protocol: location.protocol,
                 host: location.host, hostname: location.hostname, port: location.port,
                 pathname: location.pathname, search: location.search, hash: location.hash };

// ---- 环境自述 ----
out.meta = {
    // 时区也是指纹面(Intl 的解析结果 + getTimezoneOffset), 而且常被拿来跟出口 IP 的地区做交叉校验
    timezone: (function(){ try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch(e){ return null; } })(),
    timezoneOffset: new Date().getTimezoneOffset(),
    chromeVersion: (navigator.userAgent.match(/Chrome\\/([\\d.]+)/) || [])[1] || null,
    userAgent: navigator.userAgent,
    isSecureContext: window.isSecureContext,
    hasChrome: typeof window.chrome,
    chromeKeys: window.chrome ? Object.keys(window.chrome) : []
};

return out;
`;
