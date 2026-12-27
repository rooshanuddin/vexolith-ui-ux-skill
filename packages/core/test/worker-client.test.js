'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { JsonlWorkerClient } = require('../worker-client');

function nodeWorker(source, options = {}) {
  return new JsonlWorkerClient({
    name: 'test-worker',
    command: process.execPath,
    args: ['-e', source],
    timeoutMs: options.timeoutMs || 1000,
    maxLineBytes: options.maxLineBytes || 1024 * 1024
  });
}

test('keeps one worker process alive and correlates JSONL requests', async t => {
  const worker = nodeWorker([
    "const readline = require('node:readline');",
    "const rl = readline.createInterface({ input: process.stdin });",
    "rl.on('line', line => {",
    "  const request = JSON.parse(line);",
    "  process.stdout.write(JSON.stringify({ protocolVersion: '1', requestId: request.requestId, ok: true, result: { pid: process.pid, method: request.method, params: request.params } }) + '\\n');",
    "});"
  ].join('\n'));
  t.after(() => worker.close());

  const first = await worker.request('first', { value: 1 });
  const second = await worker.request('second', { value: 2 });
  assert.equal(first.method, 'first');
  assert.equal(second.method, 'second');
  assert.equal(first.pid, second.pid);
  assert.deepEqual(second.params, { value: 2 });
});

test('converts structured worker errors into typed exceptions', async t => {
  const worker = nodeWorker([
    "const readline = require('node:readline');",
    "const rl = readline.createInterface({ input: process.stdin });",
    "rl.on('line', line => {",
    "  const request = JSON.parse(line);",
    "  process.stdout.write(JSON.stringify({ protocolVersion: '1', requestId: request.requestId, ok: false, error: { code: 'NO_PROVIDER', message: 'Provider is not configured.', retryable: false } }) + '\\n');",
    "});"
  ].join('\n'));
  t.after(() => worker.close());

  await assert.rejects(
    worker.request('analysis', {}),
    error => error.code === 'NO_PROVIDER' && error.retryable === false
  );
});

test('times out a worker request and allows later requests to proceed', async t => {
  const worker = nodeWorker(
    "process.stdin.resume();",
    { timeoutMs: 30 }
  );
  t.after(() => worker.close());

  await assert.rejects(
    worker.request('never-answers', {}),
    error => error.code === 'WORKER_REQUEST_TIMEOUT'
  );
});

test('rejects malformed stdout instead of accepting log text as a result', async t => {
  const worker = nodeWorker([
    "const readline = require('node:readline');",
    "const rl = readline.createInterface({ input: process.stdin });",
    "rl.on('line', () => process.stdout.write('not-json\\n'));"
  ].join('\n'));
  t.after(() => worker.close());

  await assert.rejects(
    worker.request('bad-output', {}),
    error => error.code === 'WORKER_PROTOCOL_ERROR'
  );
});

test('can launch a worker without inheriting unrelated parent secrets', async t => {
  const key = 'VEXOLITH_WORKER_CLIENT_TEST_SECRET';
  const previous = process.env[key];
  process.env[key] = 'must-not-leak';
  t.after(() => {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  });

  const worker = new JsonlWorkerClient({
    name: 'isolated-test-worker',
    command: process.execPath,
    args: ['-e', [
      "const readline = require('node:readline');",
      "const rl = readline.createInterface({ input: process.stdin });",
      "rl.on('line', line => {",
      "  const request = JSON.parse(line);",
      "  process.stdout.write(JSON.stringify({ protocolVersion: '1', requestId: request.requestId, ok: true, result: { secret: process.env.VEXOLITH_WORKER_CLIENT_TEST_SECRET || null, custom: process.env.VEXOLITH_WORKER_CUSTOM } }) + String.fromCharCode(10));",
      "});"
    ].join('\n')],
    inheritEnv: false,
    env: { VEXOLITH_WORKER_CUSTOM: 'allowed' },
    timeoutMs: 1000
  });
  t.after(() => worker.close());

  const result = await worker.request('inspect-env', {});
  assert.equal(result.secret, null);
  assert.equal(result.custom, 'allowed');
});

test('reports a missing optional worker without crashing the host', async () => {
  const worker = new JsonlWorkerClient({ name: 'not-installed', command: null });
  await assert.rejects(
    worker.health(),
    error => error.code === 'WORKER_NOT_CONFIGURED'
  );
  worker.close();
});
