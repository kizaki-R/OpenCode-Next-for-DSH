import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveBrand, resolveStateFilePath, PROD_PACKAGE_NAME, DEV_PACKAGE_NAME } from '../lib/brand.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Prod resolution
const prod = resolveBrand({ manifest: { name: PROD_PACKAGE_NAME, version: '2.0.0' }, env: {} });
assert.equal(prod.isDev, false);
assert.equal(prod.channel, 'prod');
assert.equal(prod.pluginId, 'opencode-next');
assert.equal(prod.providerId, 'opencode-next');
assert.equal(prod.apiPrefix, '/opencode-next/api');
assert.equal(prod.navOrder, 14);
assert.equal(prod.stateFiles.cache, 'opencode-go.cache.json');
assert.equal(prod.stateFiles.picker, 'opencode-next.go-picker.json');

// 2. Dev resolution (side-by-side)
const dev = resolveBrand({ manifest: { name: DEV_PACKAGE_NAME, version: '2.0.0-dev.1' }, env: {} });
assert.equal(dev.isDev, true);
assert.equal(dev.channel, 'dev');
assert.equal(dev.pluginId, 'opencode-next-v2-dev');
assert.equal(dev.providerId, 'opencode-next-v2-dev');
assert.equal(dev.apiPrefix, '/opencode-next-v2-dev/api');
assert.notEqual(dev.navOrder, prod.navOrder);
assert.notEqual(dev.styleId, prod.styleId);
for (const key of Object.keys(prod.stateFiles)) {
  assert.notEqual(dev.stateFiles[key], prod.stateFiles[key], `stateFiles.${key} must differ between dev and prod`);
}

// 3. Env override
const envDev = resolveBrand({ manifest: { name: PROD_PACKAGE_NAME, version: '2.0.0' }, env: { OPENCODE_NEXT_CHANNEL: 'dev' } });
assert.equal(envDev.isDev, true);

// 4. State path uses DSH_HOME
const p = resolveStateFilePath('ledger', { brand: dev, env: { DSH_HOME: '/tmp/custom-dsh' } });
assert.ok(p.includes('opencode-next-v2-dev.usage-ledger.json'));

// 5. Consistency across package.json, cordis.patch.yml, and lib/ui.js
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8').replace(/^\uFEFF/, ''));
const patch = fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'lib', 'ui.js'), 'utf8');

assert.ok(patch.includes(`id: ${pkg.name}`), 'cordis.patch.yml id must match package.json name');
assert.ok(patch.includes(`name: "${pkg.name}"`), 'cordis.patch.yml name must match package.json name');
assert.ok(ui.includes(`id: '${pkg.name}'`), 'lib/ui.js _OCN_CHANNEL.id must match package.json name');
assert.ok(ui.includes(`apiPrefix: '/${pkg.name}/api'`), 'lib/ui.js apiPrefix must match package.json name');

if (pkg.name === DEV_PACKAGE_NAME) {
  assert.equal(pkg.private, true, 'dev package must be private: true to prevent accidental npm publish');
}

console.log(`PASS brand.test.mjs (current channel: ${pkg.name}@${pkg.version})`);
