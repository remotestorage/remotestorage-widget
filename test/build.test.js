// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { rmSync } from 'node:fs';
import { buildProduction } from './support/build.js';

describe('production build', () => {
  // Pages served without a UTF-8 charset decode scripts as windows-1252,
  // which turns "¿Necesitas ayuda?" into "Â¿Necesitas ayuda?"
  it('is plain ASCII, so translations survive any page encoding', async () => {
    const { outDir, code } = await buildProduction();
    rmSync(outDir, { recursive: true, force: true });
    expect(code).toContain('Necesitas ayuda');
    expect(code.match(/[^\x00-\x7f]/g) ?? []).toEqual([]);
  }, 30000);
});
