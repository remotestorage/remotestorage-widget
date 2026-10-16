// @vitest-environment node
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
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'node:module';
import { rmSync } from 'node:fs';
import vm from 'node:vm';
import { buildProduction } from './support/build.js';

const require = createRequire(import.meta.url);

describe('UMD bundle', () => {
  let build;

  beforeAll(async () => { build = await buildProduction(); }, 60000);
  afterAll(() => { if (build) rmSync(build.outDir, { recursive: true, force: true }); });

  const runInNewContext = (sandbox) => {
    vm.createContext(sandbox);
    vm.runInContext(build.code, sandbox, { filename: 'widget.js' });
  };

  // This is the exact case that used to fail with
  // "ReferenceError: self is not defined".
  it('exports the Widget class via CommonJS require()', () => {
    const Widget = require(build.bundlePath);
    expect(typeof Widget).toBe('function');
  });

  it('defines the global `Widget` as a browser <script>', () => {
    const sandbox = {};
    sandbox.self = sandbox;
    sandbox.window = sandbox;
    runInNewContext(sandbox);
    expect(typeof sandbox.Widget).toBe('function');
  });

  it('passes the Widget class to AMD define()', () => {
    let exported;
    const define = (deps, factory) => { exported = factory(); };
    define.amd = true;
    const sandbox = { define };
    sandbox.self = sandbox;
    runInNewContext(sandbox);
    expect(typeof exported).toBe('function');
  });
});
