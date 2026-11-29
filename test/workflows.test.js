// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('../.github/workflows/', import.meta.url);
const workflows = readdirSync(dir).filter(f => /\.ya?ml$/.test(f));

describe('GitHub workflows', () => {
  it('finds workflow files', () => {
    expect(workflows.length).toBeGreaterThan(0);
  });

  // A tag can be moved to point at different code; a commit SHA can't.
  // Dependabot updates the SHA and the version comment together.
  it.each(workflows)('%s pins every action to a commit SHA', (file) => {
    const uses = readFileSync(new URL(file, dir), 'utf8')
      .split('\n')
      .filter(line => /^\s*(-\s*)?uses:/.test(line))
      .map(line => line.replace(/^\s*(-\s*)?uses:\s*/, '').trim())
      .filter(ref => !ref.startsWith('./') && !ref.startsWith('docker://'));

    expect(uses.length).toBeGreaterThan(0);
    for (const ref of uses) {
      expect(ref, `${file}: ${ref}`).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+(\.\d+)*$/);
    }
  });
});
