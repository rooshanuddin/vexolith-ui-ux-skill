#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const serverPath = path.join(root, 'mcp-server', 'index.js');
const projectRootPromise = fs.mkdtemp(path.join(os.tmpdir(), 'vexolith-mcp-smoke-'));

async function main() {
  const projectRoot = await projectRootPromise;
  const child = spawn(process.execPath, [serverPath], {
    cwd: root,
    env: { ...process.env, VEXOLITH_PROJECT_ROOT: projectRoot },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  let buffer = '';
  let stderr = '';
  const pending = new Map();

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
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      if (message.id !== undefined && pending.has(message.id)) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        waiter.resolve(message);
      }
    }
  });
  child.stderr.on('data', chunk => { stderr += chunk; });

  function request(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Timed out waiting for MCP ' + method + '; stderr: ' + stderr));
      }, 12000);
      pending.set(id, {
        resolve: message => { clearTimeout(timer); resolve(message); }
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  function notify(method, params = {}) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  async function callTool(id, name, args) {
    const response = await request(id, 'tools/call', { name, arguments: args });
    if (response.error) throw new Error(name + ' failed: ' + JSON.stringify(response.error));
    if (response.result && response.result.isError) {
      throw new Error(name + ' returned isError: ' + JSON.stringify(response.result));
    }
    const textBlock = response.result && response.result.content &&
      response.result.content.find(item => item.type === 'text');
    if (!textBlock) throw new Error(name + ' returned no text result');
    return JSON.parse(textBlock.text);
  }

  try {
    const initialized = await request(1, 'initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'vexolith-ci-smoke', version: '1.0.0' }
    });
    assert.ok(initialized.result && initialized.result.serverInfo, 'MCP initialize handshake failed');
    notify('notifications/initialized');

    const listed = await request(2, 'tools/list', {});
    const tools = listed.result && listed.result.tools;
    assert.ok(Array.isArray(tools), 'MCP tools/list returned no tools');
    assert.equal(tools.length, 20, 'Expected 20 MCP tools');
    for (const name of [
      'vexolith.reference.capture',
      'vexolith.project.create',
      'vexolith.project.get',
      'vexolith.project.advance',
      'vexolith.reference.add',
      'vexolith.vertical.get',
      'vexolith.webgl.evaluate'
    ]) {
      assert.ok(tools.some(tool => tool.name === name), 'Missing MCP tool: ' + name);
    }

    const created = await callTool(3, 'vexolith.project.create', {
      name: 'MCP Smoke Project',
      vertical: 'agency',
      objective: 'Verify the shared-core MCP integration'
    });
    assert.equal(created.ok, true);
    assert.equal(created.project.id, 'mcp-smoke-project');

    const observed = await callTool(4, 'vexolith.reference.add', {
      id: 'mcp-smoke-project',
      reference: {
        url: 'https://example.com/public-demo',
        status: 'observed',
        observation: 'A sample evidence-backed capture record',
        evidence: {
          capturedAt: new Date().toISOString(),
          artifacts: ['captures/example-hero.png']
        }
      }
    });
    assert.equal(observed.ok, true);
    assert.equal(observed.project.references.length, 1);

    const advanced = await callTool(5, 'vexolith.project.advance', {
      id: 'mcp-smoke-project',
      nextPhase: 'research'
    });
    assert.equal(advanced.project.phase, 'research');

    const vertical = await callTool(6, 'vexolith.vertical.get', { vertical: 'restaurant' });
    assert.equal(vertical.policy.primaryConversion, 'reservation-or-order');

    const webgl = await callTool(7, 'vexolith.webgl.evaluate', {
      storytellingValue: 0.9,
      spatialValue: 0.9,
      interactionValue: 0.8,
      brandValue: 0.9,
      performanceBudgetAvailable: true,
      fallbackAvailable: true
    });
    assert.equal(webgl.decision.justified, true);

    const reloaded = await callTool(8, 'vexolith.project.get', { id: 'mcp-smoke-project' });
    assert.equal(reloaded.project.phase, 'research');
    assert.equal(reloaded.project.references.length, 1);

    console.log('Vexolith MCP smoke test passed: 20 tools, project persistence, reference evidence, phase transitions, vertical policy, WebGL gate.');
  } finally {
    child.kill('SIGTERM');
    await new Promise(resolve => {
      if (child.exitCode !== null || child.signalCode !== null) return resolve();
      child.once('close', resolve);
      setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 2000);
    });
    await fs.rm(projectRoot, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
