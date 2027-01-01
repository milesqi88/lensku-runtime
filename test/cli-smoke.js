'use strict';

const assert = require('assert');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CLI = path.join(ROOT, 'bin', 'lensku-runtime.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

check('list --json returns _example profile and target', () => {
  const out = execFileSync(process.execPath, [CLI, 'list', '--json'], { encoding: 'utf8' });
  const data = JSON.parse(out);
  assert.ok(data.profiles.includes('_example'));
  assert.ok(data.targets.includes('_example'));
});

check('run -e --pick --json executes inline JS in _example runtime', () => {
  const out = execFileSync(
    process.execPath,
    [
      CLI,
      'run',
      '-e',
      'window.__out__ = { navOwn: Object.getOwnPropertyNames(navigator).length, body: document.body.tagName };',
      '--pick',
      '__out__',
      '--json',
    ],
    { encoding: 'utf8' }
  );
  const data = JSON.parse(out);
  assert.strictEqual(data.ok, true);
  assert.strictEqual(data.result.navOwn, 0);
  assert.strictEqual(data.result.body, 'BODY');
});

check('run - reads script from stdin and evaluates --expr', () => {
  const res = spawnSync(
    process.execPath,
    [CLI, 'run', '-', '--expr', 'window.__val__', '--json'],
    { input: 'window.__val__ = navigator.languages.length > 0 ? "ok" : "bad";', encoding: 'utf8' }
  );
  assert.strictEqual(res.status, 0, res.stderr);
  const data = JSON.parse(res.stdout);
  assert.strictEqual(data.ok, true);
  assert.strictEqual(data.result, 'ok');
});

check('run preserves partial document.cookie in JSON error output when script throws', () => {
  const res = spawnSync(
    process.execPath,
    [
      CLI,
      'run',
      '-e',
      'document.cookie = "cli_err_cookie=1"; throw new Error("boom");',
      '--json',
    ],
    { encoding: 'utf8' }
  );
  assert.notStrictEqual(res.status, 0);
  const data = JSON.parse(res.stdout);
  assert.strictEqual(data.ok, false);
  assert.strictEqual(data.error, 'boom');
  assert.ok(data.partialCookie && data.partialCookie.includes('cli_err_cookie=1'));
});

console.log(`\ncli-smoke: ${passed}/${passed} passed`);
