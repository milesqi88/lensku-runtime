/**
 * Lensku Runtime —— Node.js Browser Environment Emulation & Local Script Parity Testing Runtime
 *
 * Public entrypoint exposing neutral APIs backed by the internal Loki VM emulation engine.
 */
'use strict';

const LokiVm = require('./src/LokiVm/lokiVm.node.js');
const loader = require('./src/LokiVm/loader.js');
const { runTarget } = require('./src/runner.js');

/**
 * Assemble the browser environment bootstrap source code for execution inside node:vm.
 *
 * @param {object} [config]
 * @param {string} [config.profile]        Browser profile name under profiles/<name>/
 * @param {string} [config.target]         Target adapter name under targets/<name>/
 * @param {object} [config.locationData]   Per-run location overrides
 * @param {string} [config.cookie]         Per-run initial document.cookie string
 * @param {Array}  [config.initialDom]     Per-run initial DOM element descriptors
 * @param {boolean}[config.proxy]          Enable debug proxy tracing (default false)
 * @param {boolean}[config.print]          Enable verbose trace logging (default false)
 * @param {boolean}[config.hideInternals]  Hide internal runtime symbols from window enumeration (default true)
 * @param {string} [prelude]               Optional script appended after environment setup
 * @returns {string}
 */
function createRuntimeCode(config, prelude) {
    return LokiVm.run(config || {}, prelude);
}

/**
 * Execute JavaScript code inside an isolated node:vm context preloaded with the emulated browser environment.
 *
 * Note: node:vm is NOT a security boundary for untrusted malicious code. See SECURITY.md.
 *
 * @param {object} options
 * @param {string} [options.file]          Path to script file (absolute or relative to src/)
 * @param {string} [options.code]          Inline JavaScript source to execute
 * @param {object} [options.sandbox]       Initial globals exposed on the vm context
 * @param {object} [options.config]        Configuration forwarded to createRuntimeCode()
 * @param {string} [options.prelude]       Optional code executed after environment setup, before target code
 * @param {string} [options.after]         Optional code executed after target code
 * @param {string|function} [options.pick] Context property name or extractor function (ctx) => any
 * @param {string} [options.filename]      Virtual filename for stack traces
 * @returns {*}
 */
function runInRuntime(options) {
    return runTarget(options);
}

/**
 * Build profile + target injection prelude/postlude code and loading metadata without executing a VM.
 *
 * @param {object} [config]
 * @returns {{ prelude: string, postlude: string, report: object }}
 */
function loadProfileAndTarget(config) {
    return loader.build(config || {});
}

module.exports = {
    createRuntimeCode,
    runInRuntime,
    loadProfileAndTarget
};
