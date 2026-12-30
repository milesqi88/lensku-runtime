/**
 * Canvas2DComplete.js —— 把 CanvasRenderingContext2D 的接口面补全
 *
 * 框架原本只实现了 2D 上下文的一小部分(实测缺 25 个方法、13 个属性, 连 measureText 都没有)。
 *
 * ★ 为什么这会要命:
 *   canvas 指纹的采集流程是「画一串东西 → toDataURL 取结果」。
 *   中间只要有一个方法不存在, 就是 TypeError, 而指纹脚本的派发器往往把整段包在
 *   try{}catch{} 里 —— 异常被吞掉, 该字段直接变【空】。
 *   表现出来不是报错, 而是"canvas 那一项没有了", 后面所有字节跟着位移。
 *   实测就是这样: toDataURL 明明返回了正确的 88598 字符, tag11 却是空的。
 *
 * 这里全部实现成【无副作用的空操作】: 反正真实像素来自 profile 录好的 toDataURL,
 * 画的过程不需要真做, 只需要"调得通、返回值形状对"。
 *
 * 只补缺失的, 不覆盖框架已有的实现。
 */
(function () {
    if (typeof CanvasRenderingContext2D === 'undefined') return;
    var P = CanvasRenderingContext2D.prototype;

    function def(name, fn) {
        if (typeof P[name] === 'function') return;          // 已有实现就别动
        try { Object.defineProperty(fn, 'name', { value: name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(fn);
        Object.defineProperty(P, name, { value: fn, writable: true, enumerable: true, configurable: true });
    }
    function prop(name, value) {
        if (name in P) return;
        Object.defineProperty(P, name, { value: value, writable: true, enumerable: true, configurable: true });
    }

    var noop = function () { };

    // ---- 路径 ----
    ['beginPath', 'closePath', 'moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo',
        'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'clip', 'fill', 'stroke'
    ].forEach(function (m) { def(m, function () { }); });

    // ---- 矩形 / 文本 ----
    ['fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText'].forEach(function (m) {
        def(m, function () { });
    });
    def('measureText', function measureText(text) {
        // 真实浏览器返回 TextMetrics。宽度按字符数粗估即可 ——
        // 指纹用的是 toDataURL 的像素, 不是这个数; 但【必须有返回值】, 否则调用方取属性会炸。
        var t = String(text == null ? '' : text);
        return {
            width: t.length * 6,
            actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * 6,
            actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2,
            fontBoundingBoxAscent: 9, fontBoundingBoxDescent: 3,
            emHeightAscent: 8, emHeightDescent: 2,
            alphabeticBaseline: 0, hangingBaseline: 7, ideographicBaseline: -2
        };
    });

    // ---- 变换 / 状态 ----
    ['save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform']
        .forEach(function (m) { def(m, function () { }); });
    def('getTransform', function getTransform() {
        return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, is2D: true, isIdentity: true };
    });

    // ---- 像素 ----
    def('getImageData', function getImageData(x, y, w, h) {
        var n = Math.max(0, (w | 0)) * Math.max(0, (h | 0)) * 4;
        return { width: w | 0, height: h | 0, data: new Uint8ClampedArray(n), colorSpace: 'srgb' };
    });
    def('createImageData', function createImageData(w, h) {
        var n = Math.max(0, (w | 0)) * Math.max(0, (h | 0)) * 4;
        return { width: w | 0, height: h | 0, data: new Uint8ClampedArray(n), colorSpace: 'srgb' };
    });
    def('putImageData', function () { });
    def('drawImage', function () { });

    // ---- 渐变 / 图案 ----
    function gradient() {
        var g = { addColorStop: function addColorStop() { } };
        lokiVm.safefunction(g.addColorStop);
        return g;
    }
    def('createLinearGradient', function createLinearGradient() { return gradient(); });
    def('createRadialGradient', function createRadialGradient() { return gradient(); });
    def('createConicGradient', function createConicGradient() { return gradient(); });
    def('createPattern', function createPattern() { return { setTransform: function () { } }; });

    // ---- 线型 / 命中测试 ----
    def('setLineDash', function () { });
    def('getLineDash', function getLineDash() { return []; });
    def('isPointInPath', function isPointInPath() { return false; });
    def('isPointInStroke', function isPointInStroke() { return false; });
    def('drawFocusIfNeeded', function () { });
    def('scrollPathIntoView', function () { });
    def('reset', function () { });

    // ---- 属性(默认值取自真实 Chrome 的初始状态) ----
    prop('fillStyle', '#000000');
    prop('strokeStyle', '#000000');
    prop('font', '10px sans-serif');
    prop('textAlign', 'start');
    prop('textBaseline', 'alphabetic');
    prop('direction', 'inherit');
    prop('globalAlpha', 1);
    prop('globalCompositeOperation', 'source-over');
    prop('lineWidth', 1);
    prop('lineCap', 'butt');
    prop('lineJoin', 'miter');
    prop('miterLimit', 10);
    prop('lineDashOffset', 0);
    prop('shadowBlur', 0);
    prop('shadowColor', 'rgba(0, 0, 0, 0)');
    prop('shadowOffsetX', 0);
    prop('shadowOffsetY', 0);
    prop('imageSmoothingEnabled', true);
    prop('imageSmoothingQuality', 'low');
    prop('filter', 'none');
    prop('letterSpacing', '0px');
    prop('wordSpacing', '0px');
    prop('fontKerning', 'auto');
    prop('fontStretch', 'normal');
    prop('fontVariantCaps', 'normal');
    prop('textRendering', 'auto');
})();
