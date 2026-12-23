// Fingerprint of everything that decides what docs/vespa/ contains: the files in vespa-src/ and the
// build scripts. tools/build-vespa.mjs stores it in docs/vespa/build.json and test/vespa-build.test.mjs
// recomputes it, so a source edit that was not rebuilt fails `npm test` instead of going unnoticed.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const IGNORED = /(^|\/)(\.DS_Store|README\.md)$/;
export const BUILD_SCRIPTS = ['tools/build-vespa.mjs', 'tools/vespa-source-hash.mjs'];

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = join(dir, entry.name);
      return entry.isDirectory() ? listFiles(full) : [full];
    });
}

export function listSourceFiles(root) {
  return [
    ...listFiles(join(root, 'vespa-src')).map((file) => relative(root, file).split(sep).join('/')),
    ...BUILD_SCRIPTS
  ]
    .filter((file) => !IGNORED.test(file))
    .sort();
}

export function computeSourceHash(root) {
  const hash = createHash('sha256');
  for (const file of listSourceFiles(root)) {
    hash.update(file);
    hash.update('\0');
    hash.update(readFileSync(join(root, file)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}
