#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { spawn } = require('node:child_process');

const serverPath = path.resolve(process.argv[2] || path.join(process.cwd(), 'mcp-server', 'index.js'));
const child = spawn(process.execPath, [serverPath], {
  stdio: ['pipe', 'pipe', 'pipe'],
  windowsHide: true,
  cwd: process.cwd()
});

let stdoutBuffer = '';
let stderr = '';
let closed = null;
const pending = new Map();

function failPending(error) {
  for (const [id, request] of pending) {
    clearTimeout(request.timer);
    request.reject(error);
    pending.delete(id);
  }
}

child.stdout.on('data', chunk => {
  stdoutBuffer += chunk.toString('utf8');
  while (true) {
    const newline = stdoutBuffer.indexOf('\n');
    if (newline < 0) break;
    const line = stdoutBuffer.slice(0, newline).trim();
    stdoutBuffer = stdoutBuffer.slice(newline + 1);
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
child.stderr.on('data', chunk => { stderr += chunk.toString('utf8'); });
child.on('error', error => failPending(error));
child.on('close', (code, signal) => {
  closed = { code, signal };
  failPending(new Error('MCP server closed before replying (code=' + code + ', signal=' + signal + ').'));
});

function request(message, timeoutMs = 7000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(message.id);
      reject(new Error('Timed out waiting for MCP response id ' + message.id));
      child.kill();
    }, timeoutMs);
    pending.set(message.id, { resolve, reject, timer });
    child.stdin.write(JSON.stringify(message) + '\n', error => {
      if (error) {
        const current = pending.get(message.id);
        if (current) {
          pending.delete(message.id);
          clearTimeout(current.timer);
          reject(error);
        }
      }
    });
  });
}

async function main() {
  try {
    const initialized = await request({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'vexolith-doctor', version: '1.0.0' }
      }
    });
    if (initialized.error) throw new Error('MCP initialize failed: ' + JSON.stringify(initialized.error));
    if (!initialized.result || !initialized.result.protocolVersion) {
      throw new Error('MCP initialize returned an invalid result.');
    }
    const packageManifest = JSON.parse(require('node:fs').readFileSync(path.join(path.dirname(serverPath), 'package.json'), 'utf8'));
    const advertisedVersion = initialized.result.serverInfo && initialized.result.serverInfo.version;
    if (advertisedVersion !== packageManifest.version) {
      throw new Error('MCP server version mismatch: advertised ' + advertisedVersion + ', package ' + packageManifest.version);
    }

    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

    const listed = await request({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    if (listed.error) throw new Error('MCP tools/list failed: ' + JSON.stringify(listed.error));
    const tools = listed.result && listed.result.tools;
    if (!Array.isArray(tools)) throw new Error('MCP tools/list did not return a tools array.');

    child.stdin.end();
    const exit = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('MCP server did not shut down after stdin closed.'));
      }, 4000);
      child.once('close', (code, signal) => {
        clearTimeout(timer);
        resolve({ code, signal });
      });
    });
    if (exit.code !== 0) throw new Error('MCP server exited with code ' + exit.code + (stderr ? ': ' + stderr : ''));

    console.log('MCP initialize + initialized notification + tools/list passed.');
    console.log('Server version: ' + advertisedVersion);
    console.log('Tool count: ' + tools.length);
    if (tools.length !== 52) throw new Error('Expected 52 tools; received ' + tools.length);
    for (const required of ['vexolith.design.catalog', 'vexolith.motion.system.recommend', 'vexolith.3d.stack.recommend', 'vexolith.design-brain.plan', 'vexolith.visual-critic.evaluate', 'vexolith.runtime.status', 'vexolith.evidence.verify', 'vexolith.intelligence.context']) {
      if (!tools.some(tool => tool.name === required)) throw new Error('Missing required tool: ' + required);
    }
    console.log('Required business visual intelligence tools are available.');
  } catch (error) {
    if (!closed) child.kill();
    console.error(error.message);
    if (stderr) console.error(stderr);
    process.exitCode = 1;
  }
}

main();
