'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createUrlGuard,
  isPublicIp,
  robotsDisallowsPath,
  clampViewport
} = require('../capture');

test('public IPv4 and global-unicast IPv6 addresses are accepted', () => {
  assert.equal(isPublicIp('8.8.8.8'), true);
  assert.equal(isPublicIp('2606:4700:4700::1111'), true);
});

test('private, reserved, and non-routable addresses are rejected', () => {
  for (const address of [
    '0.0.0.0', '10.0.0.1', '127.0.0.1', '169.254.1.1',
    '172.16.0.1', '192.168.1.1', '192.0.2.1', '198.18.0.1',
    '203.0.113.1', '224.0.0.1', 'fc00::1', 'fe80::1',
    '::1', '::', '2001:db8::1', '::ffff:127.0.0.1'
  ]) {
    assert.equal(isPublicIp(address), false, address);
  }
});

test('URL guard rejects localhost, private IPs, credentials, and unusual ports', async () => {
  const guard = createUrlGuard();
  await assert.rejects(guard('http://localhost/'), /Local and private network hosts/);
  await assert.rejects(guard('http://127.0.0.1/'), /Private, reserved/);
  await assert.rejects(guard('http://[::1]/'), /Private, reserved/);
  await assert.rejects(guard('https://user:pass@example.com/'), /embedded credentials/);
  await assert.rejects(guard('https://8.8.8.8:8443/'), /Non-standard ports/);
  await assert.rejects(guard('file:///etc/passwd'), /HTTP and HTTPS/);
});

test('URL guard allows a public IP on a standard web port', async () => {
  const guard = createUrlGuard();
  const url = await guard('https://8.8.8.8/');
  assert.equal(url.hostname, '8.8.8.8');
});

test('internal test mode allows loopback fixtures only when explicitly injected', async () => {
  const guard = createUrlGuard({ allowPrivateNetwork: true });
  const url = await guard('http://127.0.0.1:49152/test');
  assert.equal(url.port, '49152');
});

test('robots parser applies disallow rules and more-specific allow rules', () => {
  const rules = [
    'User-agent: *',
    'Disallow: /private',
    'Allow: /private/public',
    '',
    'User-agent: OtherBot',
    'Disallow: /'
  ].join('\n');

  assert.equal(robotsDisallowsPath(rules, '/private/account'), true);
  assert.equal(robotsDisallowsPath(rules, '/private/public/menu'), false);
  assert.equal(robotsDisallowsPath(rules, '/public'), false);
});

test('robots parser prioritizes a matching specific user-agent group', () => {
  const rules = [
    'User-agent: *',
    'Disallow: /',
    '',
    'User-agent: VexolithResearchBot',
    'Allow: /public'
  ].join('\n');
  assert.equal(robotsDisallowsPath(rules, '/public'), false);
});

test('viewport dimensions are bounded and validated', () => {
  assert.deepEqual(clampViewport({ width: 1280, height: 800 }), { width: 1280, height: 800 });
  assert.throws(() => clampViewport({ width: 320, height: 800 }), /between 360x600/);
  assert.throws(() => clampViewport({ width: 2000, height: 800 }), /between 360x600/);
});
