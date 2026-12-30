/**
 * WindowFlags.js —— 几个**类型/取值**必须精确的 window 标志位
 *
 * 这些不是"有没有"的问题，是"是什么"的问题。实测（loki vs 真实 Chrome，同一份页面）：
 *
 *   isSecureContext      浏览器 boolean(true)  loki function   ← WindowAlign 按名单补成了函数占位
 *   crossOriginIsolated  浏览器 boolean(false) loki object
 *   opener               浏览器 null           loki object
 *   closed               浏览器 boolean(false) loki object
 *   SharedArrayBuffer    浏览器 undefined      loki function   ← Node 的全局漏进来了
 *
 * ★ WindowAlign 的占位策略在这类字段上会帮倒忙：它只保证"名字在"，
 *   而这些字段常被用作 `if (isSecureContext)` / `typeof SharedArrayBuffer` 这样的判断。
 *   补成函数占位 → truthy 但类型错；Node 全局漏进来 → 浏览器里根本不存在的东西凭空多了一个。
 *
 * ★ SharedArrayBuffer 尤其要删：Chrome 里它只在 crossOriginIsolated 为真时才暴露，
 *   普通页面上是 undefined。Node 无条件有 —— 这是个确定性的"我不是浏览器"信号。
 *
 * 必须排在 WindowAlign 之前加载，这样 WindowAlign 只会去修描述符, 不会覆盖取值。
 */
(function () {
    function flag(name, value) {
        try {
            Object.defineProperty(window, name, {
                value: value, writable: false, enumerable: true, configurable: true
            });
        } catch (e) { }
    }

    // 安全上下文: https 页面上恒为 true
    flag('isSecureContext', true);
    // 未开启 COOP/COEP 的普通页面
    flag('crossOriginIsolated', false);
    // 不是被 window.open 打开的
    flag('opener', null);
    flag('closed', false);

    // Node 的 SharedArrayBuffer 漏进来了 —— 非 crossOriginIsolated 的页面里浏览器没有它
    try { delete window.SharedArrayBuffer; } catch (e) { }
    try {
        if (typeof SharedArrayBuffer !== 'undefined') {
            Object.defineProperty(window, 'SharedArrayBuffer', {
                get: function () { return undefined; }, configurable: true
            });
        }
    } catch (e) { }
})();
