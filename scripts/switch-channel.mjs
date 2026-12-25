#!/usr/bin/env node
/**
 * Switch OpenCode-Next v2 between:
 *   - `dev`:  side-by-side install alongside v1.1.2 (`opencode-next-v2-dev`, private: true)
 *   - `prod`: release identity (`opencode-next`, version 2.0.0, publishable)
 *
 * Usage:
 *   node scripts/switch-channel.mjs dev
 *   node scripts/switch-channel.mjs prod
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = (process.argv[2] || '').trim().toLowerCase();

if (mode !== 'dev' && mode !== 'prod') {
  console.error('Usage: node scripts/switch-channel.mjs <dev|prod>');
  process.exit(1);
}

const profiles = {
  dev: {
    channel: 'dev',
    id: 'opencode-next-v2-dev',
    version: '2.0.0-dev.1',
    privatePkg: true,
    navLabel: 'OpenCode-Next v2 (Dev)',
    navOrder: 16,
    apiPrefix: '/opencode-next-v2-dev/api',
    styleId: 'opencode-next-v2-dev-settings-style',
    storagePrefix: 'opencode-next-v2-dev'
  },
  prod: {
    channel: 'prod',
    id: 'opencode-next',
    version: '2.0.0',
    privatePkg: false,
    navLabel: 'OpenCode-Next',
    navOrder: 14,
    apiPrefix: '/opencode-next/api',
    styleId: 'opencode-next-settings-style',
    storagePrefix: 'opencode-next'
  }
};

const cfg = profiles[mode];

// 1. package.json
const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8').replace(/^\uFEFF/, ''));
pkg.name = cfg.id;
pkg.version = cfg.version;
if (cfg.privatePkg) pkg.private = true;
else delete pkg.private;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. cordis.patch.yml
const patchPath = path.join(root, 'cordis.patch.yml');
const patchYaml = [
  `# ${cfg.id} bundle patch layer`,
  '- insert:',
  `    - id: ${cfg.id}`,
  `      name: "${cfg.id}"`,
  '      config:',
  '        enabled: true',
  ''
].join('\n');
fs.writeFileSync(patchPath, patchYaml, 'utf8');

// 3. lib/ui.js channel block
const uiPath = path.join(root, 'lib', 'ui.js');
const uiSrc = fs.readFileSync(uiPath, 'utf8');
const block = [
  '/* @ocn-channel:start */',
  'const _OCN_CHANNEL = {',
  `  channel: '${cfg.channel}',`,
  `  id: '${cfg.id}',`,
  `  navLabel: '${cfg.navLabel}',`,
  `  navOrder: ${cfg.navOrder},`,
  `  apiPrefix: '${cfg.apiPrefix}',`,
  `  styleId: '${cfg.styleId}',`,
  `  storagePrefix: '${cfg.storagePrefix}'`,
  '};',
  '/* @ocn-channel:end */'
].join('\n');
const updatedUi = uiSrc.replace(/\/\* @ocn-channel:start \*\/[\s\S]*?\/\* @ocn-channel:end \*\//, block);
if (updatedUi === uiSrc && !uiSrc.includes(`id: '${cfg.id}'`)) {
  console.error('Could not find @ocn-channel markers in lib/ui.js');
  process.exit(1);
}
fs.writeFileSync(uiPath, updatedUi, 'utf8');

console.log(`Switched channel to "${mode}" (${cfg.id}@${cfg.version}).`);
