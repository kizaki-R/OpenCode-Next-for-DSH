import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8').replace(/^\uFEFF/, ''));

// 1. Package metadata sanity
assert.equal(pkg.exports['.'], './lib/index.js');
assert.equal(pkg.exports['./client'], './lib/ui.js');
assert.equal(pkg.exports['./config'], './lib/config.js');
assert.equal(pkg.dsh?.client?.platform, 'web');
assert.ok(fs.existsSync(path.join(root, pkg.icon)), 'icon file must exist');
assert.ok(fs.existsSync(path.join(root, 'cordis.patch.yml')), 'cordis.patch.yml must exist');

// 2. Pack tarball into temp dir and verify every lib file matches source
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ocn-pack-'));
try {
  execFileSync(
    process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['pack', '--pack-destination', tmpDir],
    { cwd: root, stdio: 'pipe', shell: process.platform === 'win32' }
  );
  const tgz = fs.readdirSync(tmpDir).find((f) => f.endsWith('.tgz'));
  assert.ok(tgz, 'npm pack must produce a .tgz archive');

  const extractDir = path.join(tmpDir, 'extracted');
  fs.mkdirSync(extractDir, { recursive: true });
  execFileSync('tar', ['-xzf', path.join(tmpDir, tgz), '-C', extractDir], { stdio: 'pipe' });

  const pkgRoot = path.join(extractDir, 'package');
  const walk = (dir, base = '') => {
    const files = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = base ? `${base}/${entry.name}` : entry.name;
      if (entry.isDirectory()) files.push(...walk(path.join(dir, entry.name), rel));
      else files.push(rel);
    }
    return files;
  };

  const libFiles = walk(path.join(root, 'lib'), 'lib');
  for (const rel of libFiles) {
    const srcHash = createHash('sha256').update(fs.readFileSync(path.join(root, rel))).digest('hex');
    const packedPath = path.join(pkgRoot, rel);
    assert.ok(fs.existsSync(packedPath), `packed tarball missing ${rel}`);
    const packedHash = createHash('sha256').update(fs.readFileSync(packedPath)).digest('hex');
    assert.equal(packedHash, srcHash, `packed file mismatch: ${rel}`);

    // Verify no hardcoded Windows user path leaked in shipped code
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!/C:\\Users\\[^\\]+\\/i.test(content), `hardcoded Windows path found in ${rel}`);
  }

  // Ensure free-lane modules are NOT shipped
  for (const gone of ['lib/adapter.js', 'lib/bun-transport.js', 'lib/device-flow.js', 'lib/probe.js', 'lib/token-manager.js']) {
    assert.ok(!fs.existsSync(path.join(pkgRoot, gone)), `removed free-lane file still present: ${gone}`);
  }

  console.log(`PASS package.test.mjs (${libFiles.length} lib files verified inside ${tgz})`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
