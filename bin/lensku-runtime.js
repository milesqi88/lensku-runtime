#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { runInRuntime } = require('../index.js');

const ROOT = path.resolve(__dirname, '..');

function printHelp() {
  console.log(`Lensku Runtime — Zero-dependency Node.js browser environment emulation CLI

Usage:
  lensku-runtime run [<file.js|->] [options]   Execute JS in emulated browser environment
    Options:
      -e, --eval <code>         Inline JavaScript snippet to execute
      --profile <name>          Profile under profiles/ (default: _example)
      --target <name>           Target under targets/ (default: _example)
      --pick <globalName>       Extract and print a global variable from the VM context
      --expr <jsExpr>           Evaluate expression after script and return its value
      --proxy                   Enable Proxy-based property access / missing-API tracing
      --print                   Enable verbose runtime trace logs
      --json                    Emit structured JSON output (recommended for AI agents)

  lensku-runtime list [--json]                 List available profiles/ and targets/
  lensku-runtime capture <name> [args...]      Capture a live Chrome profile via CDP (tools/capture.js)
  lensku-runtime verify <name> [args...]       Check profile drift against live Chrome (tools/verify.js)
  lensku-runtime --help                        Show this help message

Examples:
  node bin/lensku-runtime.js list --json
  node bin/lensku-runtime.js run -e "window.__out__ = { href: location.href, ua: navigator.userAgent }" --pick __out__ --json
  echo "document.title" | node bin/lensku-runtime.js run - --expr "document.title" --json`);
}

function listDirNames(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
}

function cmdList(args) {
  const asJson = args.includes('--json');
  const profiles = listDirNames(path.join(ROOT, 'profiles'));
  const targets = listDirNames(path.join(ROOT, 'targets'));
  if (asJson) {
    console.log(JSON.stringify({ profiles, targets }, null, 2));
    return;
  }
  console.log('Profiles:', profiles.join(', ') || '(none)');
  console.log('Targets: ', targets.join(', ') || '(none)');
}

function cmdRun(args) {
  let fileArg = null;
  let inlineCode = null;
  let profile = '_example';
  let target = '_example';
  let pick = null;
  let expr = null;
  let proxy = false;
  let print = false;
  let asJson = false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-e' || a === '--eval') {
      inlineCode = args[++i];
    } else if (a === '--profile') {
      profile = args[++i];
    } else if (a === '--target') {
      target = args[++i];
    } else if (a === '--pick') {
      pick = args[++i];
    } else if (a === '--expr') {
      expr = args[++i];
    } else if (a === '--proxy') {
      proxy = true;
    } else if (a === '--print') {
      print = true;
    } else if (a === '--json') {
      asJson = true;
    } else if (a === '-h' || a === '--help') {
      printHelp();
      return;
    } else if (!fileArg && (a === '-' || !a.startsWith('-'))) {
      fileArg = a;
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }

  let code = '';
  let filename = 'cli-inline.js';
  if (fileArg === '-') {
    code = fs.readFileSync(0, 'utf8');
    filename = 'stdin.js';
  } else if (fileArg) {
    const resolved = path.resolve(process.cwd(), fileArg);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Input file not found: ${resolved}`);
    }
    code = fs.readFileSync(resolved, 'utf8');
    filename = path.basename(resolved);
  }
  if (inlineCode !== null) {
    code = code ? `${code}
${inlineCode}` : inlineCode;
  }
  if (!code && !expr) {
    throw new Error('Provide an input file, "-" for stdin, -e "<code>", or --expr "<expr>"');
  }

  let after = '';
  let pickKey = pick;
  if (expr) {
    after = `globalThis.__lensku_cli_expr__ = (${expr});`;
    pickKey = '__lensku_cli_expr__';
  }

  try {
    const ctxOrVal = runInRuntime({
      code,
      after,
      filename,
      config: { profile, target, proxy, print },
      pick: pickKey || undefined,
    });

    const result = pickKey
      ? ctxOrVal
      : {
          href: ctxOrVal.location ? ctxOrVal.location.href : null,
          cookie: ctxOrVal.document ? ctxOrVal.document.cookie : '',
          title: ctxOrVal.document ? ctxOrVal.document.title : '',
        };

    if (asJson) {
      console.log(
        JSON.stringify(
          { ok: true, profile, target, picked: pickKey || null, result },
          null,
          2
        )
      );
    } else if (typeof result === 'string') {
      console.log(result);
    } else {
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    const partialCookie =
      err && err.runtimeContext && err.runtimeContext.document
        ? err.runtimeContext.document.cookie
        : undefined;
    if (asJson) {
      console.log(
        JSON.stringify(
          {
            ok: false,
            profile,
            target,
            error: err ? err.message : String(err),
            partialCookie: partialCookie || null,
          },
          null,
          2
        )
      );
    } else {
      console.error(`Error: ${err ? err.message : String(err)}`);
      if (partialCookie) console.error(`Partial document.cookie: ${partialCookie}`);
    }
    process.exit(1);
  }
}

function delegateTool(toolName, args) {
  const script = path.join(ROOT, 'tools', `${toolName}.js`);
  const res = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
  process.exit(res.status === null ? 1 : res.status);
}

try {
  const [, , cmd, ...rest] = process.argv;
  if (!cmd || cmd === '-h' || cmd === '--help') {
    printHelp();
    process.exit(0);
  }
  if (cmd === 'list') {
    cmdList(rest);
  } else if (cmd === 'run') {
    cmdRun(rest);
  } else if (cmd === 'capture' || cmd === 'verify') {
    delegateTool(cmd, rest);
  } else {
    throw new Error(`Unknown command: ${cmd}. Run with --help to see usage.`);
  }
} catch (err) {
  console.error(err && err.message ? err.message : String(err));
  process.exit(1);
}
