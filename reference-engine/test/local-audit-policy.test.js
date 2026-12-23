'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLocalUrl } = require('../local-audit');

test('local visual audit accepts loopback HTTP and HTTPS URLs', () => {
  assert.equal(parseLocalUrl('http://127.0.0.1:4173/').port, '4173');
  assert.equal(parseLocalUrl('http://localhost:3000/app').pathname, '/app');
  assert.equal(parseLocalUrl('http://[::1]:8080/').hostname, '[::1]');
});

test('local visual audit rejects public hosts, credentials, and non-web protocols', () => {
  assert.throws(() => parseLocalUrl('https://example.com/'), /restricted to localhost/);
  assert.throws(() => parseLocalUrl('http://user:pass@localhost:3000/'), /credentials/);
  assert.throws(() => parseLocalUrl('file:///etc/passwd'), /HTTP and HTTPS only/);
  assert.throws(() => parseLocalUrl('http://192.168.1.1/'), /restricted to localhost/);
});
