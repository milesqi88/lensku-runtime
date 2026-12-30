/**
 * examples/local-verify/run.js
 *
 * 3-minute zero-network local verification demo for Lensku Runtime.
 *
 * Usage:
 *   npm run verify:local            (with --allow-natives-syntax, tests all 8 groups including document.all)
 *   npm run verify:local:standard   (without --allow-natives-syntax, verifies graceful degradation for group 7)
 */
'use strict';

const assert = require('assert');
const path = require('path');
const { runInRuntime } = require('../../index.js');

const start = Date.now();
const probeFile = path.join(__dirname, 'probe.js');

const report = runInRuntime({
    file: probeFile,
    config: {
        profile: '_example',
        target: '_example',
        proxy: false,
        print: false
    },
    pick: '__PROBE_REPORT__',
    filename: 'local-verify-probe'
});

const groups = [
    ['1. Window topology & hidden internals', () => {
        const g = report.windowTopology;
        assert.strictEqual(g.identityChain, true);
        assert.strictEqual(g.openerIsNull, true);
        assert.deepStrictEqual(Array.from(g.chromeKeys), ['loadTimes', 'csi', 'app']);
        assert.strictEqual(g.internalsHidden, true);
    }],
    ['2. Navigator zero-own & same-realm frozen languages', () => {
        const g = report.navigatorParity;
        assert.strictEqual(g.ownPropCount, 0);
        assert.strictEqual(g.protoIllegalInvocation, true);
        assert.strictEqual(g.languagesSameRealmArray, true);
        assert.strictEqual(g.languagesFrozen, true);
        assert.strictEqual(g.doNotTrackIsNull, true);
    }],
    ['3. DOM & iframe contentWindow lifecycle', () => {
        const g = report.domIframeLifecycle;
        assert.strictEqual(g.bodyTag, 'BODY');
        assert.strictEqual(g.htmlTag, 'HTML');
        assert.strictEqual(g.cwNullBeforeAppend, true);
        assert.strictEqual(g.appendReturnsNode, true);
        assert.strictEqual(g.cwWindowAfterAppend, true);
        assert.strictEqual(g.cwCtorNativeShape, true);
        assert.strictEqual(g.removeReturnsNode, true);
        assert.strictEqual(g.cwNullAfterRemove, true);
    }],
    ['4. CSSStyleDeclaration Blink named getter parity', () => {
        const g = report.cssNamedProperties;
        assert.strictEqual(g.tag, '[object CSSStyleDeclaration]');
        assert.strictEqual(g.camelIsOwn, true);
        assert.strictEqual(g.kebabInOperator, true);
        assert.strictEqual(g.kebabNotInOwn, true);
        assert.strictEqual(g.getPropertyValueWorks, true);
    }],
    ['5. Native Error fidelity & function toString shape', () => {
        const g = report.errorAndNativeShape;
        assert.strictEqual(g.messagePreserved, true);
        assert.strictEqual(g.stackHasMessage, true);
        assert.strictEqual(g.typeErrorInstanceOfError, true);
        assert.strictEqual(g.errorToStringNative, true);
        assert.strictEqual(g.getElementByIdNamed, true);
    }],
    ['6. Element id reflection & safe DOM queries', () => {
        const g = report.domQueries;
        assert.strictEqual(g.idReflected, true);
        assert.strictEqual(g.getElementByIdFound, true);
        assert.strictEqual(g.emptyIdReturnsNull, true);
        assert.strictEqual(g.unknownTagSafe, true);
    }],
    ['7. document.all [[IsHTMLDDA]] semantics', () => {
        const g = report.documentAll;
        if (!g.available) {
            return 'SKIP (run with --allow-natives-syntax to verify [[IsHTMLDDA]])';
        }
        assert.strictEqual(g.falsy, true);
        assert.strictEqual(g.looseNull, true);
        assert.strictEqual(g.strictNotUndefined, true);
        assert.strictEqual(g.typeofUndefined, true);
        assert.strictEqual(g.hasElements, true);
    }],
    ['8. Target override, cookie jar & exception context retention', () => {
        const g = report.targetAndCookie;
        assert.strictEqual(g.hrefMatchesTarget, true);
        assert.strictEqual(g.originMatchesTarget, true);
        assert.strictEqual(g.cookieJarMultiWrite, true);

        let caught = null;
        try {
            runInRuntime({
                code: 'document.cookie = "partial_state=ok"; throw new Error("expected_demo_throw");',
                config: { profile: '_example', target: '_example' },
                filename: 'local-verify-exception'
            });
        } catch (e) {
            caught = e;
        }
        assert.ok(caught && caught.message === 'expected_demo_throw');
        assert.ok(caught.runtimeContext && caught.runtimeContext.document.cookie.includes('partial_state=ok'));
    }]
];

let passed = 0;
let skipped = 0;
console.log('Lensku Runtime — Local Verification (zero network, synthetic _example profile/target)\n');
for (const [label, fn] of groups) {
    const note = fn();
    if (typeof note === 'string' && note.startsWith('SKIP')) {
        skipped++;
        console.log(`SKIP - ${label} -> ${note}`);
    } else {
        passed++;
        console.log(`PASS - ${label}`);
    }
}

const elapsed = Date.now() - start;
console.log(`\nSummary: ${passed} passed, ${skipped} skipped (${groups.length} groups total) in ${elapsed}ms`);
