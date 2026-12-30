/**
 * CSSStyleDeclaration.js
 *
 * 之前这里只有一个空壳(`var cSSStyleDeclaration = {}` 挂个原型就完事),
 * 而且框架里【根本没有 window.getComputedStyle】—— 指纹脚本枚举计算样式时
 * 拿到的是个空对象, 一眼假。
 *
 * ★ Blink 的两条关键语义(实测 Chrome, 补环境最容易漏):
 *
 *   1) 驼峰属性是【实例的自有属性】(约 1200 多个), 不在原型上。
 *      原型上只有 10 个: cssText / length / parentRule / cssFloat /
 *      getPropertyPriority / getPropertyValue / item / removeProperty /
 *      setProperty / constructor。
 *
 *   2) 短横线形态走 IDL 的 "named property getter":
 *          "border-block" in cs                → true
 *          cs.getPropertyValue("border-block") → 有值
 *          Object.getOwnPropertyNames(cs)      → 【没有】短横线形态
 *      即 `in` 为真但不进自有属性名单, 计数不受影响。
 *      纯 JS 里【只有 Proxy 能忠实模拟这条】—— 把短横线名字加成自有属性
 *      或原型属性都会把 own/keys 的计数打歪, 反而暴露。
 *
 * 用法: 由使用方喂真实计算样式(从目标浏览器抓一次即可)
 *   lokiVm.memory.computedStyle      = { borderBlock: "0px none rgb(0, 0, 0)", ... }  // 驼峰 → 值
 *   lokiVm.memory.computedStyleOrder = ["-webkit-locale", "accent-color", ...]        // 数字索引顺序(短横线)
 */

var CSSStyleDeclaration = function CSSStyleDeclaration() {
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(CSSStyleDeclaration);
Object.defineProperties(CSSStyleDeclaration.prototype, {
    [Symbol.toStringTag]: {
        value: "CSSStyleDeclaration",
        configurable: true
    }
})

lokiVm.memory.cssDashToCamel = function (k) {
    if (typeof k !== 'string' || k.indexOf('-') < 0) return null;
    var s = k.charAt(0) === '-' ? k.slice(1) : k;      // -webkit-locale → webkitLocale
    return s.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
};

CSSStyleDeclaration.prototype.cssText = "";
CSSStyleDeclaration.prototype.parentRule = null;
CSSStyleDeclaration.prototype.cssFloat = "";
Object.defineProperty(CSSStyleDeclaration.prototype, 'length', {
    get: function length() { return (lokiVm.memory.computedStyleOrder || []).length; },
    configurable: true
});

CSSStyleDeclaration.prototype.getPropertyValue = function getPropertyValue(name) {
    if (name === undefined) return "";
    var n = String(name);
    if (typeof this[n] === 'string') return this[n];          // 本来就是驼峰
    var c = lokiVm.memory.cssDashToCamel(n);                  // 短横线 → 驼峰回退
    if (c && typeof this[c] === 'string') return this[c];
    return "";
}; lokiVm.safefunction(CSSStyleDeclaration.prototype.getPropertyValue);

CSSStyleDeclaration.prototype.getPropertyPriority = function getPropertyPriority(name) {
    return "";
}; lokiVm.safefunction(CSSStyleDeclaration.prototype.getPropertyPriority);

CSSStyleDeclaration.prototype.item = function item(index) {
    var order = lokiVm.memory.computedStyleOrder || [];
    var i = Number(index) || 0;
    return (i >= 0 && i < order.length) ? order[i] : "";
}; lokiVm.safefunction(CSSStyleDeclaration.prototype.item);

CSSStyleDeclaration.prototype.setProperty = function setProperty(name, value) {
    var c = lokiVm.memory.cssDashToCamel(String(name)) || String(name);
    try { this[c] = String(value); } catch (e) { }
}; lokiVm.safefunction(CSSStyleDeclaration.prototype.setProperty);

CSSStyleDeclaration.prototype.removeProperty = function removeProperty(name) {
    var old = this.getPropertyValue(name);
    var c = lokiVm.memory.cssDashToCamel(String(name)) || String(name);
    try { this[c] = ""; } catch (e) { }
    return old;
}; lokiVm.safefunction(CSSStyleDeclaration.prototype.removeProperty);

/**
 * 造一个 CSSStyleDeclaration 实例。
 * values: {驼峰名: 字符串值};  order: 数字索引对应的短横线属性名数组。
 */
lokiVm.memory.newCSSStyleDeclaration = function (values, order) {
    values = values || lokiVm.memory.computedStyle || {};
    order = order || lokiVm.memory.computedStyleOrder || [];

    var cs = {};
    cs.__proto__ = CSSStyleDeclaration.prototype;
    // 数字索引: 值是短横线形态的属性名(与 Chrome 一致)
    for (var i = 0; i < order.length; i++) {
        Object.defineProperty(cs, String(i), { value: order[i], enumerable: true, configurable: false, writable: false });
    }
    // 驼峰属性: 实例自有。
    // ★ 用【完整名单】而不是 values 的键 —— 有几个自有属性的值不是字符串,
    //   只按 values 建会少几个, 自有属性【个数】就对不上了(实测差 9 个)。
    var names = lokiVm.memory.computedStyleNames || Object.keys(values);
    for (var ni = 0; ni < names.length; ni++) {
        var k = names[ni];
        Object.defineProperty(cs, k, {
            value: Object.prototype.hasOwnProperty.call(values, k) ? values[k] : "",
            enumerable: true, configurable: false, writable: true
        });
    }

    // ★ named property getter: 短横线形态 in 为真、可取值, 但不进 own 名单
    try {
        return new Proxy(cs, {
            has: function (t, key) {
                if (key in t) return true;
                var c = lokiVm.memory.cssDashToCamel(key);
                return !!(c && c in t);
            },
            get: function (t, key) {
                if (key in t) return t[key];
                var c = lokiVm.memory.cssDashToCamel(key);
                return (c && c in t) ? t[c] : undefined;
            }
        });
    } catch (e) { return cs; }
};

// 保留这个全局实例(老代码在引用它)。它会被 ZFinalize 从 window 的自有属性名单里隐藏。
var cSSStyleDeclaration = lokiVm.memory.newCSSStyleDeclaration();
