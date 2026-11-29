import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);

// Runs the production webpack build into a temp dir, so tests never touch
// the committed build/ directory. Caller removes `outDir` when done.
export function buildProduction () {
  process.env.NODE_ENV = 'production';
  const webpack = require('webpack');
  const config = require('../../webpack.config.js');
  const outDir = mkdtempSync(path.join(tmpdir(), 'rs-widget-build-'));

  return new Promise((resolve, reject) => {
    webpack({ ...config, output: { ...config.output, path: outDir } }, (err, stats) => {
      if (err || stats.hasErrors()) return reject(err || new Error(stats.toString('errors-only')));
      const bundlePath = path.join(outDir, config.output.filename);
      resolve({ outDir, bundlePath, code: readFileSync(bundlePath, 'utf8') });
    });
  });
}
