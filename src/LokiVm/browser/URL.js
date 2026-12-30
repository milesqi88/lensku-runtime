/**
 * URL.js —— 真正能解析的 URL（此前只是个存 href 的空壳）
 *
 * ★ 为什么必须有：
 *   vm 上下文里**没有** Node 的 URL，Worker.js 里那个
 *   `if (typeof URL === 'undefined') var URL = function(u){ this.href = String(u) }`
 *   兜底实现不做任何解析 —— `new URL('/x/y','https://a.b/').href` 返回 `/x/y`。
 *
 *   代价不止是 URL 本身：`<a>` 元素的 protocol/host/pathname/search 全靠它解析。
 *   HTMLAnchorElement 与 Worker Blob URL 均依赖符合 WHATWG 规范的 URL 解析，
 *   读到 undefined 后**整段采集中止** —— 浏览器接着会创建 form/input/canvas… 共 38 个元素，
 *   loki 到第 5 个就停了，canvas 指纹和 Worker 采集因此全都没跑。
 *
 * 实现范围：RFC 3986 的解析与相对引用解析（含 remove_dot_segments），
 * 覆盖 http/https/about/blob/data 等常见形态。不追求 WHATWG 全部边角
 * （IDN、punycode、特殊 scheme 的默认端口省略等只做常见几个）。
 */
(function () {
    var DEFAULT_PORT = { 'http:': '80', 'https:': '443', 'ws:': '80', 'wss:': '443', 'ftp:': '21' };
    var SPECIAL = { 'http:': 1, 'https:': 1, 'ws:': 1, 'wss:': 1, 'ftp:': 1, 'file:': 1 };
    var RE = /^(?:([a-zA-Z][a-zA-Z0-9+.\-]*:))?(\/\/([^\/?#]*))?([^?#]*)(\?[^#]*)?(#.*)?$/;

    function removeDots(p) {
        var out = [];
        p.split('/').forEach(function (seg, i, arr) {
            if (seg === '.') { if (i === arr.length - 1) out.push(''); return; }
            if (seg === '..') { if (out.length > 1) out.pop(); if (i === arr.length - 1) out.push(''); return; }
            out.push(seg);
        });
        var r = out.join('/');
        return r.charAt(0) === '/' ? r : '/' + r;
    }

    function split(str) {
        var m = RE.exec(String(str).trim());
        if (!m) return null;
        return { scheme: m[1] || '', hasAuth: m[2] !== undefined, auth: m[3] || '',
                 path: m[4] || '', query: m[5] || '', frag: m[6] || '' };
    }

    function parseAuth(a) {
        var user = '', pass = '', host = a, port = '';
        var at = a.lastIndexOf('@');
        if (at >= 0) {
            var ui = a.slice(0, at); host = a.slice(at + 1);
            var c = ui.indexOf(':');
            if (c >= 0) { user = ui.slice(0, c); pass = ui.slice(c + 1); } else { user = ui; }
        }
        if (host.charAt(0) === '[') {                 // IPv6
            var e = host.indexOf(']');
            if (e >= 0 && host.charAt(e + 1) === ':') { port = host.slice(e + 2); host = host.slice(0, e + 1); }
        } else {
            var ci = host.lastIndexOf(':');
            if (ci >= 0) { port = host.slice(ci + 1); host = host.slice(0, ci); }
        }
        return { username: user, password: pass, hostname: host.toLowerCase(), port: port };
    }

    function resolve(refStr, baseStr) {
        var r = split(refStr);
        if (!r) throw new TypeError('Invalid URL');
        if (r.scheme) {                               // 绝对 URL, 不需要 base
            if (r.path) r.path = removeDots(r.path);  // ./ 和 ../ 也要归一化
            return r;
        }
        if (baseStr === undefined || baseStr === null || baseStr === '') throw new TypeError('Invalid URL');
        var b = split(baseStr);
        if (!b || !b.scheme) throw new TypeError('Invalid base URL');
        if (r.hasAuth) return { scheme: b.scheme, hasAuth: true, auth: r.auth,
                                path: removeDots(r.path), query: r.query, frag: r.frag };
        var path;
        if (r.path === '') {
            path = b.path;
            return { scheme: b.scheme, hasAuth: b.hasAuth, auth: b.auth, path: path,
                     query: r.query || b.query, frag: r.frag };
        }
        path = (r.path.charAt(0) === '/')
            ? removeDots(r.path)
            : removeDots(b.path.replace(/[^\/]*$/, '') + r.path);
        return { scheme: b.scheme, hasAuth: b.hasAuth, auth: b.auth, path: path,
                 query: r.query, frag: r.frag };
    }

    function build(self) {
        var s = self.__p.scheme;
        var out = s;
        if (self.__p.hasAuth) {
            out += '//';
            var a = self.__a;
            if (a.username) { out += a.username; if (a.password) out += ':' + a.password; out += '@'; }
            out += a.hostname;
            if (a.port && a.port !== DEFAULT_PORT[s]) out += ':' + a.port;
        }
        out += self.__p.path + self.__p.query + self.__p.frag;
        return out;
    }

    var URLImpl = function URL(url, base) {
        if (!(this instanceof URLImpl)) {
            throw new TypeError("Failed to construct 'URL': Please use the 'new' operator.");
        }
        var p;
        try { p = resolve(url, base === undefined ? undefined : String(base)); }
        catch (e) { throw new TypeError("Failed to construct 'URL': Invalid URL"); }
        if (!p.scheme) throw new TypeError("Failed to construct 'URL': Invalid URL");
        if (p.hasAuth && p.path === '' && SPECIAL[p.scheme]) p.path = '/';
        Object.defineProperty(this, '__p', { value: p, writable: true, configurable: true });
        Object.defineProperty(this, '__a', { value: parseAuth(p.auth), writable: true, configurable: true });
    };
    lokiVm.safefunction(URLImpl);
    Object.defineProperty(URLImpl.prototype, Symbol.toStringTag, { value: 'URL', configurable: true });

    function acc(name, get, set) {
        try { Object.defineProperty(get, 'name', { value: 'get ' + name, configurable: true }); } catch (e) { }
        lokiVm.safefunction(get);
        var d = { get: get, enumerable: true, configurable: true };
        if (set) {
            try { Object.defineProperty(set, 'name', { value: 'set ' + name, configurable: true }); } catch (e) { }
            lokiVm.safefunction(set); d.set = set;
        }
        Object.defineProperty(URLImpl.prototype, name, d);
    }

    acc('href', function () { return build(this); }, function (v) {
        var n = new URLImpl(v); this.__p = n.__p; this.__a = n.__a;
    });
    acc('protocol', function () { return this.__p.scheme; },
        function (v) { var s = String(v); if (s.slice(-1) !== ':') s += ':'; this.__p.scheme = s; });
    acc('username', function () { return this.__a.username; }, function (v) { this.__a.username = String(v); });
    acc('password', function () { return this.__a.password; }, function (v) { this.__a.password = String(v); });
    acc('hostname', function () { return this.__a.hostname; }, function (v) { this.__a.hostname = String(v).toLowerCase(); });
    acc('port', function () {
        var p = this.__a.port;
        return (p && p !== DEFAULT_PORT[this.__p.scheme]) ? p : '';
    }, function (v) { this.__a.port = String(v); });
    acc('host', function () {
        var p = this.port;
        return this.__a.hostname + (p ? ':' + p : '');
    }, function (v) { var a = parseAuth(String(v)); this.__a.hostname = a.hostname; this.__a.port = a.port; });
    acc('pathname', function () { return this.__p.path; },
        function (v) { var s = String(v); this.__p.path = s.charAt(0) === '/' ? s : '/' + s; });
    acc('search', function () { return this.__p.query === '?' ? '' : this.__p.query; },
        function (v) { var s = String(v); this.__p.query = s === '' ? '' : (s.charAt(0) === '?' ? s : '?' + s); });
    acc('hash', function () { return this.__p.frag === '#' ? '' : this.__p.frag; },
        function (v) { var s = String(v); this.__p.frag = s === '' ? '' : (s.charAt(0) === '#' ? s : '#' + s); });
    acc('origin', function () {
        if (!SPECIAL[this.__p.scheme]) return 'null';
        var p = this.port;
        return this.__p.scheme + '//' + this.__a.hostname + (p ? ':' + p : '');
    });

    URLImpl.prototype.toString = function toString() { return this.href; };
    lokiVm.safefunction(URLImpl.prototype.toString);
    URLImpl.prototype.toJSON = function toJSON() { return this.href; };
    lokiVm.safefunction(URLImpl.prototype.toJSON);

    URLImpl.canParse = function canParse(u, b) {
        try { new URLImpl(u, b); return true; } catch (e) { return false; }
    };lokiVm.safefunction(URLImpl.canParse);
    URLImpl.parse = function parse(u, b) {
        try { return new URLImpl(u, b); } catch (e) { return null; }
    };lokiVm.safefunction(URLImpl.parse);

    // 注意: 本文件的加载顺序在 Window.js 之前, 那时还没有 window
    var G = (typeof globalThis !== 'undefined') ? globalThis : this;
    G.URL = URLImpl;
    G.webkitURL = URLImpl;
})();
