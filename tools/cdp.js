/**
 * tools/cdp.js —— 极简 CDP 客户端(零依赖)
 *
 * Node 21+ 自带全局 WebSocket, 加上 fetch 就够跟 Chrome DevTools Protocol 说话了,
 * 不需要 playwright/puppeteer —— 框架不该为了抓一次快照就背一个几百 MB 的依赖。
 *
 * 用法:
 *   const cdp = await CDP.open('http://localhost:9222');
 *   const r = await cdp.evaluate('navigator.userAgent');
 *   await cdp.close();
 */
'use strict';

class CDP {
    constructor(ws, targetId, base) {
        this.ws = ws; this.targetId = targetId; this.base = base;
        this._id = 0; this._pending = new Map();
        ws.addEventListener('message', (ev) => {
            let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
            const p = this._pending.get(msg.id);
            if (!p) return;
            this._pending.delete(msg.id);
            msg.error ? p.reject(new Error(msg.error.message || JSON.stringify(msg.error))) : p.resolve(msg.result);
        });
    }

    send(method, params) {
        const id = ++this._id;
        return new Promise((resolve, reject) => {
            this._pending.set(id, { resolve, reject });
            this.ws.send(JSON.stringify({ id, method, params: params || {} }));
            setTimeout(() => {
                if (this._pending.has(id)) { this._pending.delete(id); reject(new Error(`CDP 超时: ${method}`)); }
            }, 30000);
        });
    }

    /** 在页面里求值, 返回结构化结果(用 JSON 序列化跨进程搬运) */
    async evaluate(expression) {
        const r = await this.send('Runtime.evaluate', {
            expression: `(function(){ return JSON.stringify((function(){ ${expression} })()); })()`,
            returnByValue: true, awaitPromise: true
        });
        if (r.exceptionDetails) {
            const e = r.exceptionDetails;
            throw new Error('页面内求值抛异常: ' + (e.exception && e.exception.description || e.text));
        }
        return JSON.parse(r.result.value);
    }

    async close() {
        try { this.ws.close(); } catch (e) { }
        // 顺手把我们开的这个空白页关掉, 别在浏览器里堆一地标签
        try { await fetch(`${this.base}/json/close/${this.targetId}`); } catch (e) { }
    }

    /** 新开一个 about:blank 标签并接上 —— 干净、不受目标站点 JS 干扰 */
    static async open(base) {
        base = (base || 'http://localhost:9222').replace(/\/$/, '');
        let info;
        try {
            const res = await fetch(`${base}/json/new?about:blank`, { method: 'PUT' });
            info = await res.json();
        } catch (e) {
            throw new Error(`连不上 ${base} —— 浏览器是否带 --remote-debugging-port 启动? (${e.message})`);
        }
        const ws = new WebSocket(info.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
            ws.addEventListener('open', resolve, { once: true });
            ws.addEventListener('error', () => reject(new Error('WebSocket 连接失败')), { once: true });
        });
        const cdp = new CDP(ws, info.id, base);
        await cdp.send('Runtime.enable');
        return cdp;
    }
}

module.exports = CDP;
