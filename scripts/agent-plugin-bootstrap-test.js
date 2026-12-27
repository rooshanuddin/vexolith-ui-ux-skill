#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const pluginRoot = path.join(root, '.dist', 'plugins', 'agent-plugin');
const pluginManifest = require(path.join(pluginRoot, 'vexolith-package.json'));
const packageManifest = require(path.join(pluginRoot, 'mcp-server', 'package.json'));
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-agent-plugin-bootstrap-'));
const pluginData = path.join(tempRoot, 'plugin-data');
const projectRoot = path.join(pluginData, 'project');
const bootstrap = path.join(pluginRoot, 'mcp-bootstrap.js');

function waitForClose(child, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (child.exitCode !== null || child.signalCode !== null) {
      resolve({ code: child.exitCode, signal: child.signalCode });
      return;
    }
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Timed out waiting for the bundled MCP bootstrap to exit.'));
    }, timeoutMs);
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });
}

async function launchAndVerify(label) {
  const child = spawn(process.execPath, [bootstrap], {
    cwd: pluginRoot,
    env: {
      ...process.env,
      VEXOLITH_PLUGIN_ROOT: pluginRoot,
      VEXOLITH_PLUGIN_DATA: pluginData,
      VEXOLITH_PROJECT_ROOT: projectRoot
    },
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true
  });

  let buffer = '';
  let stderr = '';
  let closed = false;
  let nextId = 1;
  const pending = new Map();

  function rejectPending(error) {
    for (const request of pending.values()) {
      clearTimeout(request.timer);
      request.reject(error);
    }
    pending.clear();
  }

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try { message = JSON.parse(line); } catch { continue; }
      if (message.id !== undefined && pending.has(message.id)) {
        const request = pending.get(message.id);
        pending.delete(message.id);
        clearTimeout(request.timer);
        request.resolve(message);
      }
    }
  });
  child.stderr.on('data', chunk => { stderr += chunk; });
  child.on('error', error => rejectPending(error));
  child.on('close', (code, signal) => {
    closed = true;
    rejectPending(new Error(
      'Bootstrap MCP process closed unexpectedly (code=' + code + ', signal=' + signal + '). ' + stderr
    ));
  });

  function request(method, params = {}, timeoutMs = 90000) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(label + ': timed out waiting for ' + method + '. ' + stderr));
        child.kill();
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      child.stdin.write(JSON.stringify({
        jsonrpc: '2.0',
        id,
        method,
        params
      }) + '\n', error => {
        if (error) {
          const current = pending.get(id);
          if (!current) return;
          pending.delete(id);
          clearTimeout(current.timer);
          reject(error);
        }
      });
    });
  }

  try {
    const initialized = await request('initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'vexolith-plugin-bootstrap-test', version: '1.0.0' }
    });
    if (initialized.error) throw new Error('initialize failed: ' + JSON.stringify(initialized.error));
    assert.equal(initialized.result?.serverInfo?.version, packageManifest.version);
    assert.equal(initialized.result?.serverInfo?.name, 'vexolith-ui-ux-skill');

    child.stdin.write(JSON.stringify({
      jsonrpc: '2.0',
      method: 'notifications/initialized'
    }) + '\n');

    const listed = await request('tools/list');
    if (listed.error) throw new Error('tools/list failed: ' + JSON.stringify(listed.error));
    assert.equal(listed.result?.tools?.length, 52);
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.motion.system.recommend'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.3d.stack.recommend'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.design-brain.plan'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.visual-critic.evaluate'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.intelligence.context'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.evidence.verify'));
    assert.ok(listed.result.tools.some(tool => tool.name === 'vexolith.runtime.status'));
    return { version: initialized.result.serverInfo.version, toolCount: listed.result.tools.length };
  } finally {
    if (!closed && child.stdin.writable) child.stdin.end();
    if (!closed) {
      try { await waitForClose(child, 10000); }
      catch { child.kill(); }
    }
  }
}

async function main() {
  try {
    assert.ok(fs.existsSync(bootstrap), 'Generated Agent Plugin is missing mcp-bootstrap.js');
    assert.equal(pluginManifest.version, require(path.join(root, 'package.json')).version);
    assert.ok(fs.existsSync(path.join(pluginRoot, 'mcp.json')));

    const first = await launchAndVerify('first launch');
    const markerPath = path.join(pluginData, 'mcp-runtime', '.vexolith-bootstrap.json');
    const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
    assert.ok(marker.lockHash);
    assert.ok(fs.existsSync(path.join(pluginData, 'mcp-runtime', 'node_modules', '@modelcontextprotocol', 'sdk')));
    assert.ok(fs.existsSync(path.join(pluginData, 'mcp-runtime', 'node_modules', 'zod')));
    assert.ok(fs.existsSync(projectRoot));

    const firstInstalledAt = marker.installedAt;
    const second = await launchAndVerify('cached launch');
    const cachedMarker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
    assert.equal(cachedMarker.installedAt, firstInstalledAt, 'second launch should reuse the locked runtime cache');

    console.log('Portable Agent Plugin bootstrap passed: first-run npm provisioning, MCP initialize, tools/list (' +
      first.toolCount + ' tools, server ' + first.version + '), writable plugin data, and cached second launch (' +
      second.toolCount + ' tools).');
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
