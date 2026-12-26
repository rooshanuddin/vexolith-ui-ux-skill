#!/usr/bin/env node
'use strict';

// Agent Plugin 1.0 installs may be read-only and do not run npm install hooks.
// Install the bundled MCP server's pinned dependencies into the plugin's
// persistent writable data directory, then launch the server with NODE_PATH.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

function fail(message) {
  process.stderr.write('[Vexolith MCP bootstrap] ' + message + '\n');
  process.exit(1);
}

function runNpmCi(runtimeDir) {
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(command, [
    'ci',
    '--prefix', runtimeDir,
    '--omit=dev',
    '--no-audit',
    '--no-fund'
  ], {
    encoding: 'utf8',
    windowsHide: true,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'ignore', 'pipe']
  });

  if (result.error) fail('Unable to start npm: ' + result.error.message);
  if (result.status !== 0) {
    const detail = result.stderr ? String(result.stderr).trim() : '';
    fail('Dependency installation failed. Install Node.js 20+ and npm, then retry. ' + detail);
  }
}

function main() {
  const pluginRoot = path.resolve(process.env.VEXOLITH_PLUGIN_ROOT || __dirname);
  const pluginData = path.resolve(
    process.env.VEXOLITH_PLUGIN_DATA ||
    path.join(os.homedir(), '.vexolith', 'plugin-data', 'agent-plugin')
  );
  const sourceServer = path.join(pluginRoot, 'mcp-server');
  const serverPath = path.join(sourceServer, 'index.js');
  const sourceManifest = path.join(sourceServer, 'package.json');
  const sourceLock = path.join(sourceServer, 'package-lock.json');

  for (const file of [serverPath, sourceManifest, sourceLock]) {
    if (!fs.existsSync(file)) fail('Missing bundled runtime file: ' + file);
  }

  const runtimeDir = path.join(pluginData, 'mcp-runtime');
  const runtimeServer = path.join(pluginRoot, 'mcp-server', 'index.js');
  const runtimeModules = path.join(runtimeDir, 'node_modules');
  const stateFile = path.join(runtimeDir, '.vexolith-bootstrap.json');
  const lockHash = crypto.createHash('sha256')
    .update(fs.readFileSync(sourceLock))
    .digest('hex');

  fs.mkdirSync(runtimeDir, { recursive: true });

  let state = null;
  try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {}
  const ready = state && state.lockHash === lockHash &&
    fs.existsSync(path.join(runtimeModules, '@modelcontextprotocol', 'sdk')) &&
    fs.existsSync(path.join(runtimeModules, 'zod'));

  if (!ready) {
    fs.copyFileSync(sourceManifest, path.join(runtimeDir, 'package.json'));
    fs.copyFileSync(sourceLock, path.join(runtimeDir, 'package-lock.json'));
    runNpmCi(runtimeDir);
    fs.writeFileSync(stateFile, JSON.stringify({
      schemaVersion: 1,
      lockHash,
      installedAt: new Date().toISOString()
    }, null, 2) + '\n', 'utf8');
  }

  const projectRoot = path.resolve(
    process.env.VEXOLITH_PROJECT_ROOT || path.join(pluginData, 'project')
  );
  fs.mkdirSync(projectRoot, { recursive: true });

  const nodePath = [
    runtimeModules,
    process.env.NODE_PATH || ''
  ].filter(Boolean).join(path.delimiter);

  const child = spawn(process.execPath, [serverPath], {
    cwd: pluginRoot,
    env: {
      ...process.env,
      NODE_PATH: nodePath,
      VEXOLITH_PROJECT_ROOT: projectRoot
    },
    stdio: 'inherit',
    windowsHide: true
  });

  child.on('error', error => fail('Unable to start the MCP server: ' + error.message));
  child.on('close', (code, signal) => {
    if (signal) {
      process.stderr.write('[Vexolith MCP bootstrap] MCP server stopped by ' + signal + '\n');
      process.exitCode = 1;
    } else {
      process.exitCode = code === null ? 1 : code;
    }
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      if (!child.killed) child.kill(signal);
    });
  }
}

main();
