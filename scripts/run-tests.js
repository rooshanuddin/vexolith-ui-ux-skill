#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const roots = [
  path.join(root, 'packages', 'core', 'test'),
  path.join(root, 'reference-engine', 'test')
];
const explicitFiles = [
  path.join(root, 'scripts', 'installer.test.js')
];

function collectTests(directory, result = []) {
  if (!fs.existsSync(directory)) return result;
  const entries = fs.readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      collectTests(absolute, result);
    } else if (entry.isFile() && entry.name.endsWith('.test.js')) {
      result.push(absolute);
    }
  }
  return result;
}

const files = [...new Set([
  ...roots.flatMap(directory => collectTests(directory)),
  ...explicitFiles.filter(file => fs.existsSync(file))
])].sort();

if (files.length === 0) {
  process.stderr.write('No Vexolith test files were discovered.\n');
  process.exit(1);
}

const relativeFiles = files.map(file => path.relative(root, file));
process.stdout.write('Running ' + files.length + ' test files using Node.js test runner.\n');

const result = spawnSync(process.execPath, ['--test', ...relativeFiles], {
  cwd: root,
  stdio: 'inherit',
  windowsHide: true
});

if (result.error) {
  process.stderr.write('Unable to start Node.js test runner: ' + result.error.message + '\n');
  process.exit(1);
}
if (result.signal) {
  process.stderr.write('Node.js test runner terminated by signal: ' + result.signal + '\n');
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
