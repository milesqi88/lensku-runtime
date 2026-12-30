/**
 * 站点独有的补桩示例。
 * 在所有通用桩与 ZFinalize 之后加载 —— 可以覆盖通用行为，但请克制：
 * 凡是【所有站点都该有】的东西，应该往 src/LokiVm/browser/ 里补，不要留在这。
 */
// 例: 目标站会读一个自定义全局
// window.__SITE_FLAG__ = 1;
// lokiVm.memory.internalGlobals.push('__SITE_FLAG__');   // 不想被数进 window 自有属性就登记一下
