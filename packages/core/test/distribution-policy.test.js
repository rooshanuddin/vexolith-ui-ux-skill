'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getDistributionTargets,
  getDistributionTarget,
  evaluateDistributionReadiness
} = require('../distribution-policy');

test('distribution target registry includes official marketplace and registry routes', () => {
  const ids = getDistributionTargets().map(target => target.id);
  for (const id of [
    'openai-chatgpt-codex',
    'anthropic-claude-directory',
    'google-antigravity',
    'cursor-marketplace',
    'opencode-npm',
    'gemini-cli-gallery',
    'cline-marketplace',
    'official-mcp-registry',
    'qwen-code',
    'roo-code'
  ]) assert.ok(ids.includes(id), 'Missing target: ' + id);
});

test('distribution readiness remains blocked when any required evidence is absent', () => {
  const result = evaluateDistributionReadiness('google-antigravity', {
    productionReleasePassed: true,
    agyPluginValidationPassed: true
  });
  assert.equal(result.readyToSubmit, false);
  assert.ok(result.missing.length > 0);
});

test('distribution URLs must be public HTTPS values', () => {
  const result = evaluateDistributionReadiness('openai-chatgpt-codex', {
    productionReleasePassed: true,
    packageSecurityScanPassed: true,
    verifiedPublisherIdentity: true,
    pluginZipBuilt: true,
    remoteMcpEndpoint: 'http://localhost:3000/mcp'
  });
  assert.equal(result.readyToSubmit, false);
  assert.ok(result.missing.some(item => item.id === 'remoteMcpEndpoint'));
});

test('distribution target facts must be explicit, not inferred', () => {
  const result = evaluateDistributionReadiness('official-mcp-registry', {
    productionReleasePassed: true,
    mcpPublicPackageOrEndpoint: true,
    mcpRegistryNamespaceVerified: true
  });
  assert.equal(result.readyToSubmit, false);
  assert.ok(result.missing.some(item => item.id === 'mcpServerJsonValid'));
  assert.ok(result.missing.some(item => item.id === 'mcpPublisherPublished'));
});

test('unknown distribution target fails with a clear error', () => {
  assert.throws(() => getDistributionTarget('unknown-marketplace'), /unknown distribution target/);
});
