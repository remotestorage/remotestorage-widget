/**
 * Regression guard for the UMD bundle.
 *
 * The bundle is consumed in several ways:
 *   - Node / CommonJS (e.g. SvelteKit & other SSR bundlers resolve `main`)
 *   - a plain browser `<script>` tag (exposes the global `Widget`)
 *   - an AMD loader (`define(...)`)
 *
 * A webpack UMD wrapper evaluates its global root eagerly, so a bad
 * `output.globalObject` (webpack's default is `self`) makes simply *loading*
 * the bundle throw in Node: "ReferenceError: self is not defined".
 *
 * See https://github.com/remotestorage/remotestorage-widget/issues/145
 */

const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const bundlePath = path.resolve(__dirname, '..', 'build', 'widget.js');
const code = fs.readFileSync(bundlePath, 'utf8');

const runInNewContext = (sandbox) => {
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'widget.js' });
};

// 1. Node / CommonJS: loading the bundle must not throw and must export the
//    Widget class. This is the exact case that used to fail with
//    "ReferenceError: self is not defined".
delete require.cache[require.resolve(bundlePath)];
const Widget = require(bundlePath);
assert.strictEqual(
  typeof Widget,
  'function',
  'CommonJS require() should export the Widget class'
);

// 2. Browser <script>: the global `Widget` must be defined.
{
  const sandbox = {};
  sandbox.self = sandbox;
  sandbox.window = sandbox;
  runInNewContext(sandbox);
  assert.strictEqual(
    typeof sandbox.Widget,
    'function',
    'Browser <script> usage should define the global `Widget`'
  );
}

// 3. AMD: `define` should receive the Widget class.
{
  let exported;
  const define = (deps, factory) => { exported = factory(); };
  define.amd = true;
  const sandbox = { define };
  sandbox.self = sandbox;
  runInNewContext(sandbox);
  assert.strictEqual(
    typeof exported,
    'function',
    'AMD define() should receive the Widget class'
  );
}

console.log('UMD regression guard passed: CommonJS, browser global and AMD all work.');
