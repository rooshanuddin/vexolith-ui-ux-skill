#!/usr/bin/env node
'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');

const serverPath = path.resolve(process.argv[2] || path.join(process.cwd(), 'mcp-server', 'index.js'));
const requests = [
  {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'vexolith-doctor', version: '1.0.0' }
    }
  },
  { jsonrpc: '2.0', method: 'notifications/initialized' },
  { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }
];

const result = spawnSync(process.execPath, [serverPath], {
  input: requests.map(item => JSON.stringify(item)).join('\n') + '\n',
  encoding: 'utf8',
  timeout: 15000,
  windowsHide: true,
  cwd: process.cwd()
});

if (result.error) {
  console.error('MCP process could not start: ' + result.error.message);
  process.exit(1);
}
if (result.status !== 0) {
  console.error('MCP process exited with status ' + result.status);
  if (result.stderr) console.error(result.stderr);
  process.exit(1);
}

const messages = String(result.stdout || '').split(/\r?\n/).filter(Boolean).flatMap(line => {
  try { return [JSON.parse(line)]; } catch { return []; }
});
const listed = messages.find(message => message.id === 2 && message.result && Array.isArray(message.result.tools));
if (!listed) {
  console.error('MCP tools/list response was not received.');
  if (result.stderr) console.error(result.stderr);
  if (result.stdout) console.error(result.stdout);
  process.exit(1);
}
const tools = listed.result.tools;
console.log('MCP handshake passed. Tool count: ' + tools.length);
if (tools.length !== 36) {
  console.error('Expected 36 tools; received ' + tools.length);
  process.exit(1);
}
for (const required of ['vexolith.design.catalog', 'vexolith.motion.system.recommend', 'vexolith.3d.stack.recommend']) {
  if (!tools.some(tool => tool.name === required)) {
    console.error('Missing required tool: ' + required);
    process.exit(1);
  }
}
console.log('Required business visual intelligence tools are available.');
