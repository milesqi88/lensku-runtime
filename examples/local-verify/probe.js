/**
 * examples/local-verify/probe.js
 *
 * Synthetic browser-feature probe executed inside Lensku Runtime.
 * Zero network access, zero external sites — purely tests Web IDL / DOM / BOM parity invariants.
 */
(function runSyntheticProbe() {
    var report = {};

    // 1. Window topology & hidden internal symbols
    var winOwn = Object.getOwnPropertyNames(window);
    var winKeys = Object.keys(window);
    report.windowTopology = {
        identityChain: (window === self && self === parent && parent === top && top === frames),
        openerIsNull: (window.opener === null),
        chromeKeys: (typeof window.chrome === 'object' && window.chrome) ? Object.keys(window.chrome) : [],
        internalsHidden: (winOwn.indexOf('lokiVm') === -1 && winKeys.indexOf('lokiVm') === -1 && winOwn.indexOf('cSSStyleDeclaration') === -1)
    };

    // 2. Navigator zero own properties, Illegal invocation on prototype, same-realm frozen languages
    var protoThrows = false;
    try {
        Object.getOwnPropertyDescriptor(Navigator.prototype, 'userAgent').get.call(Navigator.prototype);
    } catch (e) {
        protoThrows = (e instanceof TypeError);
    }
    report.navigatorParity = {
        ownPropCount: Object.getOwnPropertyNames(navigator).length,
        protoIllegalInvocation: protoThrows,
        languagesSameRealmArray: (Object.getPrototypeOf(navigator.languages) === Array.prototype),
        languagesFrozen: Object.isFrozen(navigator.languages),
        doNotTrackIsNull: (navigator.doNotTrack === null)
    };

    // 3. DOM & iframe contentWindow lifecycle
    var iframe = document.createElement('iframe');
    var cwBefore = iframe.contentWindow;
    var appendRet = document.body.appendChild(iframe);
    var cwAfter = iframe.contentWindow;
    var cwCtorStr = cwAfter ? Function.prototype.toString.call(cwAfter.constructor) : '';
    var removeRet = document.body.removeChild(iframe);
    var cwRemoved = iframe.contentWindow;
    report.domIframeLifecycle = {
        bodyTag: document.body.tagName,
        htmlTag: document.documentElement.tagName,
        cwNullBeforeAppend: (cwBefore === null),
        appendReturnsNode: (appendRet === iframe),
        cwWindowAfterAppend: (Object.prototype.toString.call(cwAfter) === '[object Window]'),
        cwCtorNativeShape: (cwCtorStr === 'function Window() { [native code] }'),
        removeReturnsNode: (removeRet === iframe),
        cwNullAfterRemove: (cwRemoved === null)
    };

    // 4. CSSStyleDeclaration camelCase own props + kebab-case IDL named getter
    var cs = window.getComputedStyle(document.body);
    var csOwn = Object.getOwnPropertyNames(cs);
    report.cssNamedProperties = {
        tag: Object.prototype.toString.call(cs),
        camelIsOwn: (csOwn.indexOf('alignContent') >= 0),
        kebabInOperator: ('align-content' in cs),
        kebabNotInOwn: (csOwn.indexOf('align-content') === -1),
        getPropertyValueWorks: (cs.getPropertyValue('align-content') === 'normal')
    };

    // 5. Native Error fidelity & named native function shape
    var err = new Error('probe-message');
    var te = new TypeError('type-check');
    report.errorAndNativeShape = {
        messagePreserved: (err.message === 'probe-message'),
        stackHasMessage: (typeof err.stack === 'string' && err.stack.indexOf('probe-message') >= 0),
        typeErrorInstanceOfError: (te instanceof Error),
        errorToStringNative: (Function.prototype.toString.call(Error) === 'function Error() { [native code] }'),
        getElementByIdNamed: (Function.prototype.toString.call(document.getElementById) === 'function getElementById() { [native code] }')
    };

    // 6. Element id reflection & safe DOM queries
    var div = document.createElement('div');
    div.id = 'lensku-probe-node';
    report.domQueries = {
        idReflected: (div.id === 'lensku-probe-node' && div.getAttribute('id') === 'lensku-probe-node'),
        getElementByIdFound: (document.getElementById('lensku-probe-node') !== null),
        emptyIdReturnsNull: (document.getElementById('') === null),
        unknownTagSafe: (document.getElementsByTagName('section').length === 0)
    };

    // 7. document.all [[IsHTMLDDA]] (requires --allow-natives-syntax; gracefully skipped otherwise)
    if (lokiVm.memory.documentAllAvailable) {
        report.documentAll = {
            available: true,
            falsy: (!document.all),
            looseNull: (document.all == null),
            strictNotUndefined: (document.all !== undefined),
            typeofUndefined: (typeof document.all === 'undefined'),
            hasElements: (document.all.length >= 3)
        };
    } else {
        report.documentAll = {
            available: false,
            skipped: true
        };
    }

    // 8. Target location & cookie behavior
    document.cookie = 'probe_alpha=1; path=/';
    document.cookie = 'probe_beta=2; path=/';
    report.targetAndCookie = {
        hrefMatchesTarget: (location.href === 'https://example.com/some/page?a=1'),
        originMatchesTarget: (window.origin === 'https://example.com'),
        cookieJarMultiWrite: (document.cookie.indexOf('probe_alpha=1') >= 0 && document.cookie.indexOf('probe_beta=2') >= 0)
    };

    window.__PROBE_REPORT__ = report;
})();
