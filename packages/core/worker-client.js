'use strict';

const { spawn } = require('node:child_process');
const crypto = require('node:crypto');

const PROTOCOL_VERSION = '1';
const DEFAULT_TIMEOUT_MS = 120000;
const MAX_PENDING_REQUESTS = 32;
const DEFAULT_MAX_LINE_BYTES = 12 * 1024 * 1024;

class WorkerClientError extends Error {
  constructor(code, message, options = {}) {
    super(message);
    this.name = 'WorkerClientError';
    this.code = code;
    this.retryable = options.retryable === true;
    this.worker = options.worker || null;
  }
}

class JsonlWorkerClient {
  constructor(options = {}) {
    this.name = options.name || 'worker';
    this.command = typeof options.command === 'string' && options.command.trim()
      ? options.command
      : null;
    this.args = Array.isArray(options.args) ? [...options.args] : [];
    this.cwd = options.cwd || process.cwd();
    this.env = options.env || {};
    this.inheritEnv = options.inheritEnv !== false;
    this.timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_TIMEOUT_MS;
    this.maxLineBytes = Number.isInteger(options.maxLineBytes) && options.maxLineBytes > 0
      ? options.maxLineBytes
      : DEFAULT_MAX_LINE_BYTES;
    this.pending = new Map();
    this.child = null;
    this.stdoutBuffer = Buffer.alloc(0);
    this.stderrTail = '';
    this.closed = false;
  }

  get isConfigured() {
    return Boolean(this.command);
  }

  get isRunning() {
    return Boolean(this.child && this.child.exitCode === null && !this.child.killed);
  }

  async request(method, params = {}, options = {}) {
    if (this.closed) {
      throw new WorkerClientError('WORKER_CLIENT_CLOSED', this.name + ' client has been closed.', {
        worker: this.name
      });
    }
    if (!this.command) {
      throw new WorkerClientError(
        'WORKER_NOT_CONFIGURED',
        this.name + ' is not configured. Set its executable path or install its runtime.',
        { worker: this.name }
      );
    }
    if (typeof method !== 'string' || !method.trim()) {
      throw new TypeError('worker method must be a non-empty string');
    }
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      throw new TypeError('worker params must be an object');
    }
    if (this.pending.size >= MAX_PENDING_REQUESTS) {
      throw new WorkerClientError(
        'WORKER_QUEUE_FULL',
        this.name + ' has reached its pending request limit.',
        { worker: this.name, retryable: true }
      );
    }

    const child = this._ensureStarted();
    const requestId = crypto.randomUUID();
    const timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : this.timeoutMs;
    const payload = JSON.stringify({
      protocolVersion: PROTOCOL_VERSION,
      requestId,
      method,
      params
    }) + '\n';

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this._settle(requestId, new WorkerClientError(
          'WORKER_REQUEST_TIMEOUT',
          this.name + ' did not answer within ' + timeoutMs + ' ms.',
          { worker: this.name, retryable: true }
        ));
      }, timeoutMs);

      this.pending.set(requestId, { resolve, reject, timer });
      child.stdin.write(payload, 'utf8', error => {
        if (error) {
          this._settle(requestId, new WorkerClientError(
            'WORKER_WRITE_FAILED',
            this.name + ' could not accept the request: ' + error.message,
            { worker: this.name, retryable: true }
          ));
        }
      });
    });
  }

  async health(options = {}) {
    return this.request('health', {}, options);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this._rejectAll(new WorkerClientError(
      'WORKER_CLIENT_CLOSED',
      this.name + ' client has been closed.',
      { worker: this.name, retryable: true }
    ));
    const child = this.child;
    this.child = null;
    this.stdoutBuffer = Buffer.alloc(0);
    if (child && child.exitCode === null) child.kill();
  }

  _ensureStarted() {
    if (this.child && this.child.exitCode === null && !this.child.killed) {
      return this.child;
    }

    this.stdoutBuffer = Buffer.alloc(0);
    this.stderrTail = '';
    let child;
    try {
      child = spawn(this.command, this.args, {
        cwd: this.cwd,
        env: { ...(this.inheritEnv ? process.env : {}), ...this.env },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        shell: false
      });
    } catch (error) {
      throw new WorkerClientError(
        'WORKER_START_FAILED',
        this.name + ' could not be started: ' + error.message,
        { worker: this.name, retryable: true }
      );
    }

    this.child = child;
    child.stdout.on('data', chunk => this._onStdout(child, chunk));
    child.stderr.on('data', chunk => this._onStderr(child, chunk));
    child.on('error', error => {
      if (this.child !== child) return;
      this.child = null;
      this._rejectAll(new WorkerClientError(
        'WORKER_START_FAILED',
        this.name + ' process failed: ' + error.message,
        { worker: this.name, retryable: true }
      ));
    });
    child.on('exit', (code, signal) => {
      if (this.child !== child) return;
      this.child = null;
      this.stdoutBuffer = Buffer.alloc(0);
      const detail = this.stderrTail ? ' Worker stderr: ' + this.stderrTail : '';
      this._rejectAll(new WorkerClientError(
        'WORKER_EXITED',
        this.name + ' exited (code=' + code + ', signal=' + signal + ').' + detail,
        { worker: this.name, retryable: true }
      ));
    });
    return child;
  }

  _onStdout(child, chunk) {
    if (this.child !== child) return;
    this.stdoutBuffer = Buffer.concat([this.stdoutBuffer, Buffer.from(chunk)]);
    if (this.stdoutBuffer.length > this.maxLineBytes && !this.stdoutBuffer.includes(10)) {
      this._failProtocol(child, 'Worker response exceeded the configured line limit.');
      return;
    }

    while (true) {
      const newline = this.stdoutBuffer.indexOf(10);
      if (newline < 0) break;
      const line = this.stdoutBuffer.subarray(0, newline);
      this.stdoutBuffer = this.stdoutBuffer.subarray(newline + 1);
      if (line.length > this.maxLineBytes) {
        this._failProtocol(child, 'Worker response exceeded the configured line limit.');
        return;
      }
      if (line.length === 0) continue;

      let response;
      try {
        response = JSON.parse(line.toString('utf8').replace(/\r$/, ''));
      } catch {
        this._failProtocol(child, 'Worker emitted a non-JSON line on stdout.');
        return;
      }

      if (!response || typeof response !== 'object' ||
          response.protocolVersion !== PROTOCOL_VERSION ||
          typeof response.requestId !== 'string' ||
          typeof response.ok !== 'boolean') {
        this._failProtocol(child, 'Worker emitted a response with an invalid protocol envelope.');
        return;
      }

      const pending = this.pending.get(response.requestId);
      if (!pending) continue; // A timed-out request may complete after its caller has left.
      if (response.ok) {
        if (!Object.prototype.hasOwnProperty.call(response, 'result')) {
          this._settle(response.requestId, new WorkerClientError(
            'WORKER_PROTOCOL_ERROR',
            this.name + ' returned ok=true without a result.',
            { worker: this.name }
          ));
        } else {
          this._settle(response.requestId, null, response.result);
        }
      } else {
        const error = response.error && typeof response.error === 'object'
          ? response.error
          : {};
        this._settle(response.requestId, new WorkerClientError(
          typeof error.code === 'string' ? error.code : 'WORKER_REQUEST_FAILED',
          typeof error.message === 'string' ? error.message : this.name + ' request failed.',
          { worker: this.name, retryable: error.retryable === true }
        ));
      }
    }

    if (this.stdoutBuffer.length > this.maxLineBytes) {
      this._failProtocol(child, 'Worker response exceeded the configured line limit.');
    }
  }

  _onStderr(child, chunk) {
    if (this.child !== child) return;
    this.stderrTail = (this.stderrTail + chunk.toString('utf8')).slice(-4096);
  }

  _failProtocol(child, message) {
    if (this.child !== child) return;
    this.child = null;
    this.stdoutBuffer = Buffer.alloc(0);
    this._rejectAll(new WorkerClientError(
      'WORKER_PROTOCOL_ERROR',
      this.name + ': ' + message,
      { worker: this.name }
    ));
    if (child.exitCode === null) child.kill();
  }

  _settle(requestId, error, result) {
    const pending = this.pending.get(requestId);
    if (!pending) return;
    this.pending.delete(requestId);
    clearTimeout(pending.timer);
    if (error) pending.reject(error);
    else pending.resolve(result);
  }

  _rejectAll(error) {
    for (const [requestId, pending] of this.pending) {
      clearTimeout(pending.timer);
      pending.reject(error);
      this.pending.delete(requestId);
    }
  }
}

module.exports = { JsonlWorkerClient, WorkerClientError, PROTOCOL_VERSION };
