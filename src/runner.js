/**
 * src/runner.js —— 跑一段目标代码的统一入口
 *
 * 把这七步收成一处: 建 sandbox → createContext → LokiVm.run(config, prelude)
 *   → 读目标文件 → runInContext → 从沙箱取结果。
 *
 * 为什么值得收: 早先每个入口都各抄一遍这段, 代价不是难看, 是【会各自漂移】——
 * 框架加了 profile/target 之后, 谁改谁不改全凭记性, 而落后的副本照样"能跑",
 * 只是悄悄用着旧行为。这个项目在同类问题上栽过好几次。
 *
 * 统一封装 sandbox 创建、环境拼装、vm.runInContext 执行与结果提取。
 * 供任意调用方以一致方式执行目标脚本。
 *
 * 用法:
 *   const { runTarget } = require('./runner.js');
 *
 *   const ctx = runTarget({
 *     file: 'Target/ali_1_1.js',      // 目标 JS(相对 src/), 或用 code 直接给源码
 *     sandbox: { UA_t: t },           // 注入沙箱的变量
 *     prelude: 'lokiVm.AddPlugin(...)',  // 补环境之后、目标代码之前执行
 *     config: { proxy: false, print: false },
 *   });
 *   return ctx.finale_n;              // 结果从沙箱里取
 *
 * 或者直接取某个键: runTarget({..., pick: 'finale_n'})
 */
'use strict';

const vm = require('vm');
const fs = require('fs');
const path = require('path');
const LokiVm = require('./LokiVm/lokiVm.node.js');

const SRC = __dirname;

/**
 * @param {object}   o
 * @param {string}  [o.file]     目标 JS 路径(相对 src/)
 * @param {string}  [o.code]     直接给源码; 与 file 二选一, 两个都给则 file 在前
 * @param {object}  [o.sandbox]  注入沙箱的变量
 * @param {object}  [o.config]   传给 LokiVm.run 的配置
 *                               开关: proxy / print / hasOwnPropertyDebug / hideInternals
 *                               数据: profile(浏览器画像) / target(站点适配层)
 * @param {string}  [o.prelude]  补环境之后、目标代码之前执行的代码
 * @param {string}  [o.after]    目标代码之后执行的代码(常用来把结果算出来放进沙箱)
 * @param {string|function} [o.pick] 从沙箱取结果: 键名或 ctx => any
 * @returns 沙箱对象; 给了 pick 就返回取出来的值
 */
function runTarget(o) {
    o = o || {};
    const ctx = Object.assign({}, o.sandbox);
    vm.createContext(ctx);

    let targetCode = '';
    if (o.file) {
        const p = path.isAbsolute(o.file) ? o.file : path.join(SRC, o.file);
        if (!fs.existsSync(p)) throw new Error(`目标文件不存在: ${p}`);
        targetCode = fs.readFileSync(p, 'utf-8');
    }
    if (o.code) targetCode += (targetCode ? '\n' : '') + o.code;

    const lokiVmCode = LokiVm.run(o.config || {}, o.prelude);
    try {
        vm.runInContext(lokiVmCode + targetCode + (o.after ? '\n' + o.after : ''), ctx, {
            filename: o.filename || 'loki'
        });
    } catch (e) {
        // ★ 把已经建好的沙箱挂到异常上再抛。
        //   目标代码可能已经写了一部分结果(最典型的是 document.cookie)才抛错;
        //   调用方可据此读取脚本抛错前已写入的部分状态（如 document.cookie），
        //   而不是把已经算出来的值一起丢掉。
        if (e && (typeof e === 'object' || typeof e === 'function')) {
            try { e.lokiCtx = ctx; e.runtimeContext = ctx; } catch (_) { }
        }
        throw e;
    }

    if (typeof o.pick === 'function') return o.pick(ctx);
    if (typeof o.pick === 'string') return ctx[o.pick];
    return ctx;
}

module.exports = { runTarget };
