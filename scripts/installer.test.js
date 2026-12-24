'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const {
  stripJsonComments,
  readJsonConfig,
  writeJsonConfig,
  makeServerEntry,
  addServerEntry,
  removeServerEntry,
  isManaged,
  writeMarker
} = require('./installer-core');
const { parseArgs } = require('./cli');

test('JSONC parser removes comments and trailing commas without altering URL strings', () => {
  const raw = `{
    // keep comments out of parsed config, preserve string values
    "url": "https://example.com/a//b",
    "mcpServers": { "other": { "command": "node", "args": ["server.js",], }, },
  }`;
  const parsed = JSON.parse(stripJsonComments(raw));
  assert.equal(parsed.url, 'https://example.com/a//b');
  assert.equal(parsed.mcpServers.other.args[0], 'server.js');
  const stringWithJsonPunctuation = JSON.parse(stripJsonComments('{"text":", } and , ]", "array": [1, 2,],}'));
  assert.equal(stringWithJsonPunctuation.text, ', } and , ]');
  assert.deepEqual(stringWithJsonPunctuation.array, [1, 2]);
  const trailingCommaOnNextLine = JSON.parse(stripJsonComments('{"array":[1,2,]\n,}'));
  assert.deepEqual(trailingCommaOnNextLine.array, [1, 2]);
});

test('JSON config updates preserve unrelated server entries', () => {
  const config = { mcpServers: { existing: { command: 'node', args: ['other.js'] } } };
  addServerEntry(config, 'mcpServers', makeServerEntry('/home/user/.vexolith/runtime/mcp-server/index.js', 'node'));
  assert.deepEqual(config.mcpServers.existing.args, ['other.js']);
  assert.deepEqual(config.mcpServers.vexolith.args, ['/home/user/.vexolith/runtime/mcp-server/index.js']);
  removeServerEntry(config, 'mcpServers');
  assert.deepEqual(Object.keys(config.mcpServers), ['existing']);
});

test('OpenCode uses its native mcp.servers configuration shape', () => {
  const config = { model: 'test/model' };
  addServerEntry(config, 'opencode', makeServerEntry('/runtime/mcp-server/index.js', '/node'));
  assert.deepEqual(config.mcp, {
    servers: {
      vexolith: {
        type: 'local',
        command: ['/node', '/runtime/mcp-server/index.js']
      }
    }
  });
  assert.equal(config.model, 'test/model');
});

test('Cline entry never pre-approves tools', () => {
  const entry = makeServerEntry('/runtime/mcp-server/index.js', '/node', true);
  assert.deepEqual(entry.autoApprove, []);
  assert.equal(entry.disabled, undefined);
});

test('JSON config write creates a backup before replacing an existing file', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-installer-'));
  const file = path.join(temp, 'settings.json');
  fs.writeFileSync(file, '{ "other": true }\n');
  const backupDir = path.join(temp, 'backups');
  writeJsonConfig(file, { other: true, mcpServers: {} }, { backupDir });
  const backups = fs.readdirSync(backupDir).filter(name => name.endsWith('.bak'));
  assert.equal(backups.length, 1);
  assert.match(fs.readFileSync(path.join(backupDir, backups[0]), 'utf8'), /"other": true/);
  assert.equal(fs.readdirSync(temp).some(name => name.includes('.vexolith-backup-')), false);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { other: true, mcpServers: {} });
  fs.rmSync(temp, { recursive: true, force: true });
});

test('ownership marker is explicit and does not claim unmarked paths', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-marker-'));
  const directory = path.join(temp, 'managed');
  fs.mkdirSync(directory);
  assert.equal(isManaged(directory), false);
  writeMarker(directory, { managedBy: 'vexolith-installer', schemaVersion: 1, kind: 'skill', target: directory });
  assert.equal(isManaged(directory), true);
  writeMarker(directory, { managedBy: 'vexolith-installer', schemaVersion: 1, kind: 'runtime', target: path.join(temp, 'other') });
  assert.equal(isManaged(directory), false);
  fs.rmSync(temp, { recursive: true, force: true });
});

test('CLI defaults to global automatic setup and accepts explicit agent lists', () => {
  const defaults = parseArgs(['setup']);
  assert.equal(defaults.command, 'setup');
  assert.equal(defaults.scope, 'global');
  assert.equal(defaults.mcp, true);
  assert.equal(parseArgs(['setup', '--auto']).auto, true);
  assert.deepEqual(parseArgs(['setup', '--agent', 'codex,opencode']).agents, ['codex', 'opencode']);
  assert.equal(parseArgs(['setup', '--scope', 'project']).scope, 'project');
  assert.equal(parseArgs(['setup', '--with-browser']).browser, true);
});

test('CLI rejects invalid scope and unsupported options', () => {
  assert.throws(() => parseArgs(['setup', '--scope', 'everywhere']), /--scope must be global or project/);
  assert.throws(() => parseArgs(['setup', '--unknown']), /Unknown option/);
});


test('project-scoped Codex install is reversible and never removes the shared user runtime', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-project-scope-'));
  const home = path.join(temp, 'home');
  const project = path.join(temp, 'project');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'project', '--project', project,
    '--agent', 'codex', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const skill = path.join(project, '.agents', 'skills', 'vexolith', 'SKILL.md');
  const runtime = path.join(home, '.vexolith', 'runtime', 'mcp-server', 'index.js');
  const config = path.join(project, '.codex', 'config.toml');
  assert.equal(fs.existsSync(skill), true);
  assert.equal(fs.existsSync(runtime), true);
  assert.ok(fs.readFileSync(config, 'utf8').includes('[mcp_servers.vexolith]'));
  assert.match(fs.readFileSync(config, 'utf8'), /# BEGIN VEXOLITH MANAGED MCP/);

  const remove = spawnSync(process.execPath, [
    cli, 'uninstall', '--scope', 'project', '--project', project
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(skill), false);
  assert.equal(fs.existsSync(runtime), true);
  assert.doesNotMatch(fs.readFileSync(config, 'utf8'), /# BEGIN VEXOLITH MANAGED MCP/);
  fs.rmSync(temp, { recursive: true, force: true });
});


test('project-scoped Cline setup never writes to the user-global MCP settings file', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-cline-project-'));
  const home = path.join(temp, 'home');
  const project = path.join(temp, 'project');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'project', '--project', project,
    '--agent', 'cline', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  assert.equal(fs.existsSync(path.join(home, '.cline', 'data', 'settings', 'cline_mcp_settings.json')), false);
  assert.equal(fs.existsSync(path.join(project, '.agents', 'skills', 'vexolith', 'SKILL.md')), true);
  assert.equal(fs.existsSync(path.join(project, '.cline', 'skills', 'vexolith', 'SKILL.md')), true);
  const runtime = path.join(home, '.vexolith', 'runtime', 'mcp-server', 'index.js');
  assert.equal(fs.existsSync(runtime), true);
  const remove = spawnSync(process.execPath, [
    cli, 'uninstall', '--scope', 'project', '--project', project
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(runtime), true);
  assert.equal(fs.existsSync(path.join(project, '.agents', 'skills', 'vexolith')), false);
  assert.equal(fs.existsSync(path.join(project, '.cline', 'skills', 'vexolith')), false);
  fs.rmSync(temp, { recursive: true, force: true });
});


test('project-scoped Cursor install and uninstall remove both native skill and MCP config', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-cursor-project-'));
  const home = path.join(temp, 'home');
  const project = path.join(temp, 'project');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'project', '--project', project,
    '--agent', 'cursor', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const sharedSkill = path.join(project, '.agents', 'skills', 'vexolith', 'SKILL.md');
  const nativeSkill = path.join(project, '.cursor', 'skills', 'vexolith', 'SKILL.md');
  const config = path.join(project, '.cursor', 'mcp.json');
  assert.equal(fs.existsSync(sharedSkill), true);
  assert.equal(fs.existsSync(nativeSkill), true);
  assert.ok(JSON.parse(fs.readFileSync(config, 'utf8')).mcpServers.vexolith);

  const remove = spawnSync(process.execPath, [
    cli, 'uninstall', '--scope', 'project', '--project', project
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(path.dirname(sharedSkill)), false);
  assert.equal(fs.existsSync(path.dirname(nativeSkill)), false);
  const remaining = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.equal(remaining.mcpServers, undefined);
  fs.rmSync(temp, { recursive: true, force: true });
});


test('project-scoped VS Code Copilot setup installs native Skill and workspace MCP config', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-copilot-project-'));
  const home = path.join(temp, 'home');
  const project = path.join(temp, 'project');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(project, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home, COPILOT_HOME: path.join(home, '.copilot') };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'project', '--project', project,
    '--agent', 'vscode-copilot', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const sharedSkill = path.join(project, '.agents', 'skills', 'vexolith', 'SKILL.md');
  const nativeSkill = path.join(project, '.github', 'skills', 'vexolith', 'SKILL.md');
  const config = path.join(project, '.mcp.json');
  assert.equal(fs.existsSync(sharedSkill), true);
  assert.equal(fs.existsSync(nativeSkill), true);
  const parsed = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.equal(parsed.mcpServers.vexolith.command, process.execPath);
  assert.ok(parsed.mcpServers.vexolith.args.some(value => value.endsWith(path.join('mcp-server', 'index.js'))));

  const remove = spawnSync(process.execPath, [
    cli, 'uninstall', '--scope', 'project', '--project', project
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(path.dirname(sharedSkill)), false);
  assert.equal(fs.existsSync(path.dirname(nativeSkill)), false);
  assert.equal(JSON.parse(fs.readFileSync(config, 'utf8')).mcpServers, undefined);
  fs.rmSync(temp, { recursive: true, force: true });
});

test('uninstall preserves a pre-existing Cursor MCP entry that already points to the Vexolith runtime', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-preserve-existing-mcp-'));
  const home = path.join(temp, 'home');
  const cursorDir = path.join(home, '.cursor');
  fs.mkdirSync(cursorDir, { recursive: true });
  const runtimeServer = path.join(home, '.vexolith', 'runtime', 'mcp-server', 'index.js');
  const config = path.join(cursorDir, 'mcp.json');
  fs.writeFileSync(config, JSON.stringify({
    mcpServers: {
      vexolith: { command: process.execPath, args: [runtimeServer], env: {} },
      unrelated: { command: 'node', args: ['keep-me.js'] }
    }
  }), 'utf8');
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'global', '--agent', 'cursor', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const stateFile = path.join(home, '.vexolith', 'installer-state.json');
  assert.equal(fs.existsSync(stateFile), false, 'an existing connection must not be claimed as installer-owned');

  const remove = spawnSync(process.execPath, [cli, 'uninstall'], {
    encoding: 'utf8', env, timeout: 30000
  });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  const remaining = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.ok(remaining.mcpServers.vexolith);
  assert.ok(remaining.mcpServers.unrelated);
  assert.equal(fs.existsSync(runtimeServer), true, 'runtime must remain while a pre-existing connection references it');
  fs.rmSync(temp, { recursive: true, force: true });
});

test('global VS Code Copilot setup honors COPILOT_HOME and preserves existing MCP servers', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-copilot-global-'));
  const home = path.join(temp, 'home');
  const copilotHome = path.join(temp, 'custom-copilot');
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(copilotHome, { recursive: true });
  const config = path.join(copilotHome, 'mcp-config.json');
  fs.writeFileSync(config, JSON.stringify({ mcpServers: { existing: { command: 'node', args: ['existing.js'] } } }), 'utf8');
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home, COPILOT_HOME: copilotHome };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'global', '--agent', 'vscode-copilot', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const parsed = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.ok(parsed.mcpServers.existing);
  assert.ok(parsed.mcpServers.vexolith);
  assert.equal(fs.existsSync(path.join(copilotHome, 'skills', 'vexolith', 'SKILL.md')), true);
  const ownership = JSON.parse(fs.readFileSync(path.join(home, '.vexolith', 'installer-state.json'), 'utf8'));
  assert.equal(ownership.mcpEntries.length, 1);
  assert.equal(ownership.mcpEntries[0].agentId, 'vscode-copilot');

  const remove = spawnSync(process.execPath, [
    cli, 'uninstall'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(path.join(copilotHome, 'skills', 'vexolith')), false);
  const remaining = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.ok(remaining.mcpServers.existing);
  assert.equal(remaining.mcpServers.vexolith, undefined);
  fs.rmSync(temp, { recursive: true, force: true });
});

test('Cline global MCP config honors CLINE_DIR when CLINE_DATA_DIR is unset', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-cline-dir-'));
  const home = path.join(temp, 'home');
  const clineDir = path.join(temp, 'custom-cline');
  fs.mkdirSync(home, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLINE_DIR: clineDir };
  delete env.CLINE_DATA_DIR;
  delete env.CLINE_MCP_SETTINGS_PATH;
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'global', '--agent', 'cline', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const config = path.join(clineDir, 'data', 'settings', 'cline_mcp_settings.json');
  const parsed = JSON.parse(fs.readFileSync(config, 'utf8'));
  assert.ok(parsed.mcpServers.vexolith);
  assert.deepEqual(parsed.mcpServers.vexolith.autoApprove, []);
  const customSkill = path.join(clineDir, 'skills', 'vexolith', 'SKILL.md');
  assert.equal(fs.existsSync(customSkill), true);
  assert.equal(fs.existsSync(path.join(home, '.cline', 'skills', 'vexolith')), false);

  const remove = spawnSync(process.execPath, [cli, 'uninstall'], {
    encoding: 'utf8', env, timeout: 30000
  });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(path.dirname(customSkill)), false);
  fs.rmSync(temp, { recursive: true, force: true });
});


test('global uninstall retains shared runtime when a detected CLI host cannot be inspected', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexolith-unverified-cli-'));
  const home = path.join(temp, 'home');
  const emptyPath = path.join(temp, 'empty-path');
  fs.mkdirSync(path.join(home, '.codex'), { recursive: true });
  fs.mkdirSync(emptyPath, { recursive: true });
  const cli = path.join(__dirname, 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home, PATH: emptyPath };
  const setup = spawnSync(process.execPath, [
    cli, 'setup', '--scope', 'global', '--agent', 'codex', '--no-deps'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(setup.status, 0, setup.stderr || setup.stdout);
  const runtime = path.join(home, '.vexolith', 'runtime', 'mcp-server', 'index.js');
  assert.equal(fs.existsSync(runtime), true);

  const remove = spawnSync(process.execPath, [
    cli, 'uninstall'
  ], { encoding: 'utf8', env, timeout: 30000 });
  assert.equal(remove.status, 0, remove.stderr || remove.stdout);
  assert.equal(fs.existsSync(runtime), true);
  assert.match(remove.stdout, /shared runtime is retained|Shared runtime retained/i);
  fs.rmSync(temp, { recursive: true, force: true });
});
