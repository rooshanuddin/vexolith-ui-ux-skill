'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const INSTALL_VERSION = '2.5.0-alpha.1';
const MARKER = '.vexolith-install.json';
const MANAGED_SERVER_NAME = 'vexolith';

const AGENTS = Object.freeze([
  {
    id: 'claude-code',
    name: 'Claude Code',
    binaries: ['claude'], presencePaths: ['.claude'],
    skillPaths: ['.claude/skills/vexolith'],
    mcp: { kind: 'cli', command: 'claude', add: ['mcp', 'add', '--scope', 'user', '--transport', 'stdio', MANAGED_SERVER_NAME, '--', '{{node}}', '{{server}}'], remove: ['mcp', 'remove', MANAGED_SERVER_NAME], docs: 'https://code.claude.com/docs/en/mcp' }
  },
  {
    id: 'codex',
    name: 'Codex CLI and Codex IDE',
    binaries: ['codex'], presencePaths: ['.codex'],
    skillPaths: [],
    mcp: { kind: 'cli', command: 'codex', add: ['mcp', 'add', MANAGED_SERVER_NAME, '--', '{{node}}', '{{server}}'], remove: ['mcp', 'remove', MANAGED_SERVER_NAME], docs: 'https://developers.openai.com/codex/mcp' }
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    binaries: ['opencode'], presencePaths: ['.config/opencode'],
    skillPaths: [],
    mcp: { kind: 'json', file: '.config/opencode/opencode.json', shape: 'opencode', docs: 'https://opencode.ai/docs/mcp-servers' }
  },
  {
    id: 'cursor',
    name: 'Cursor',
    binaries: ['cursor'], presencePaths: ['.cursor'],
    skillPaths: ['.cursor/skills/vexolith'],
    mcp: { kind: 'json', file: '.cursor/mcp.json', shape: 'mcpServers', docs: 'https://docs.cursor.com/context/mcp' }
  },
  {
    id: 'cline',
    name: 'Cline',
    binaries: ['cline'], presencePaths: ['.cline'],
    skillPaths: ['.cline/skills/vexolith'],
    mcp: { kind: 'json', file: '.cline/data/settings/cline_mcp_settings.json', shape: 'mcpServers', cline: true, docs: 'https://docs.cline.bot/mcp/mcp-overview' }
  },
  {
    id: 'qwen-code',
    name: 'Qwen Code',
    binaries: ['qwen'], presencePaths: ['.qwen'],
    skillPaths: [],
    mcp: { kind: 'json', file: '.qwen/settings.json', shape: 'mcpServers', docs: 'https://qwenlm.github.io/qwen-code-docs/en/users/features/mcp/' }
  },
  {
    id: 'antigravity',
    name: 'Google Antigravity',
    binaries: ['agy', 'antigravity'], presencePaths: ['.gemini/config'],
    skillPaths: [],
    mcp: { kind: 'json', file: '.gemini/config/mcp_config.json', shape: 'mcpServers', docs: 'https://antigravity.google/docs/mcp/' }
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    binaries: ['gemini'], presencePaths: [], presenceFiles: ['.gemini/settings.json'],
    skillPaths: [],
    mcp: { kind: 'cli', command: 'gemini', add: ['mcp', 'add', '--scope', 'user', '--transport', 'stdio', MANAGED_SERVER_NAME, '{{node}}', '{{server}}'], remove: ['mcp', 'remove', MANAGED_SERVER_NAME], docs: 'https://google-gemini.github.io/gemini-cli/docs/tools/mcp-server.html' },
    note: 'MCP is configured natively. Gemini CLI skills/extensions are a separate provider format.'
  },
  {
    id: 'vscode-copilot',
    name: 'VS Code GitHub Copilot',
    binaries: [], presencePaths: ['.copilot'], presenceFiles: ['.copilot/mcp-config.json'],
    skillPaths: ['.copilot/skills/vexolith'],
    projectSkillPaths: ['.github/skills/vexolith'],
    mcp: { kind: 'json', file: '.copilot/mcp-config.json', shape: 'mcpServers', docs: 'https://code.visualstudio.com/docs/agents/reference/mcp-configuration' },
    note: 'The project MCP file is .mcp.json and requires the workspace-root MCP configuration setting to be enabled in Copilot.'
  },
  {
    id: 'windsurf',
    name: 'Windsurf',
    binaries: ['windsurf'], presencePaths: ['.codeium/windsurf'],
    skillPaths: [],
    mcp: { kind: 'json', file: '.codeium/windsurf/mcp_config.json', shape: 'mcpServers', docs: 'https://docs.windsurf.com/windsurf/cascade/mcp' },
    note: 'MCP setup only. No native Skill directory is assumed.'
  }
]);

function assertSafePathWithin(root, target, options = {}) {
  const rootPath = path.resolve(root);
  const targetPath = path.resolve(target);
  const relative = path.relative(rootPath, targetPath);
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new Error('Installer target must be a child of its configured root: ' + targetPath);
  }
  let rootReal;
  try { rootReal = fs.realpathSync(rootPath); }
  catch (error) { throw new Error('Installer root is unavailable: ' + rootPath + ': ' + error.message); }
  const segments = relative.split(path.sep).filter(Boolean);
  let current = rootReal;
  for (let index = 0; index < segments.length; index += 1) {
    current = path.join(current, segments[index]);
    const leaf = index === segments.length - 1;
    let stat;
    try { stat = fs.lstatSync(current); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (leaf && options.createLeafDirectory) {
        fs.mkdirSync(current);
        stat = fs.lstatSync(current);
      } else if (!leaf && options.createParents) {
        fs.mkdirSync(current);
        stat = fs.lstatSync(current);
      } else {
        continue;
      }
    }
    if (stat.isSymbolicLink()) throw new Error('Installer refuses a symlinked path component: ' + current);
    if (!leaf && !stat.isDirectory()) throw new Error('Installer path component is not a directory: ' + current);
    if (leaf && options.leafType === 'directory' && !stat.isDirectory()) throw new Error('Installer target is not a directory: ' + current);
    if (leaf && options.leafType === 'file' && !stat.isFile()) throw new Error('Installer target is not a regular file: ' + current);
  }
  const resolved = path.join(rootReal, ...segments);
  const resolvedRelative = path.relative(rootReal, resolved);
  if (!resolvedRelative || resolvedRelative === '..' || resolvedRelative.startsWith('..' + path.sep) || path.isAbsolute(resolvedRelative)) {
    throw new Error('Installer target resolves outside its configured root: ' + targetPath);
  }
  return resolved;
}
function expandHome(value, home = os.homedir()) {
  if (value === '~') return home;
  if (value.startsWith('~/')) return path.join(home, value.slice(2));
  return value;
}

function stripJsonComments(input) {
  let output = '';
  let inString = false;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const next = input[i + 1];
    if (lineComment) {
      if (char === '\n') { lineComment = false; output += '\n'; }
      else output += ' ';
      continue;
    }
    if (blockComment) {
      if (char === '*' && next === '/') { output += '  '; i++; blockComment = false; }
      else output += char === '\n' ? '\n' : ' ';
      continue;
    }
    if (inString) {
      output += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') { inString = true; output += char; continue; }
    if (char === '/' && next === '/') { lineComment = true; output += '  '; i++; continue; }
    if (char === '/' && next === '*') { blockComment = true; output += '  '; i++; continue; }
    output += char;
  }
  if (inString || blockComment) throw new Error('Invalid JSONC: unterminated string or comment');
  // Remove trailing commas with a small lexical pass; never mutate string contents.
  let clean = '';
  inString = false;
  escaped = false;
  for (let i = 0; i < output.length; i++) {
    const char = output[i];
    if (inString) {
      clean += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      clean += char;
      continue;
    }
    if (char === ',') {
      let next = i + 1;
      while (next < output.length && /\s/.test(output[next])) next++;
      if (output[next] === '}' || output[next] === ']') continue;
    }
    clean += char;
  }
  return clean;
}

function readJsonConfig(file) {
  if (!fs.existsSync(file)) return {};
  const raw = fs.readFileSync(file, 'utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(stripJsonComments(raw));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('config root must be an object');
    return parsed;
  } catch (error) {
    throw new Error('Cannot safely update ' + file + ': ' + error.message + '. Original file is left untouched.');
  }
}

function writeJsonConfig(file, value, options = {}) {
  if (options.safeRoot) assertSafePathWithin(options.safeRoot, file, { createParents: true, leafType: 'file' });
  else fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file)) {
    const stat = fs.lstatSync(file);
    if (stat.isSymbolicLink() || !stat.isFile()) throw new Error('Refusing to replace a symlink or non-file config: ' + file);
  }
  if (fs.existsSync(file) && options.backup !== false) {
    const backupDir = options.backupDir || path.join(os.homedir(), '.vexolith', 'backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const digest = crypto.createHash('sha256').update(path.resolve(file)).digest('hex').slice(0, 12);
    const backup = path.join(backupDir, path.basename(file) + '.' + digest + '.' + Date.now() + '.' + crypto.randomUUID() + '.bak');
    fs.copyFileSync(file, backup, fs.constants.COPYFILE_EXCL);
  }
  const temporary = file + '.vexolith-' + process.pid + '-' + crypto.randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
    fs.renameSync(temporary, file);
  } catch (error) {
    try { fs.rmSync(temporary, { force: true }); } catch {}
    throw error;
  }
}

function makeServerEntry(serverPath, nodePath, cline = false) {
  const entry = {
    command: nodePath,
    args: [serverPath],
    env: {},
    };
  if (cline) entry.autoApprove = [];
  return entry;
}

function addServerEntry(config, shape, entry) {
  if (shape === 'opencode') {
    config.mcp ||= {};
    config.mcp.servers ||= {};
    config.mcp.servers[MANAGED_SERVER_NAME] = { type: 'local', command: [entry.command, ...entry.args] };
    return config;
  }
  if (shape === 'vscode') {
    config.servers ||= {};
    config.servers[MANAGED_SERVER_NAME] = {
      type: 'stdio',
      command: entry.command,
      args: entry.args,
      env: entry.env
    };
    return config;
  }
  config.mcpServers ||= {};
  config.mcpServers[MANAGED_SERVER_NAME] = entry;
  return config;
}

function removeServerEntry(config, shape) {
  if (shape === 'opencode') {
    if (config.mcp && config.mcp.servers) {
      delete config.mcp.servers[MANAGED_SERVER_NAME];
      if (Object.keys(config.mcp.servers).length === 0) delete config.mcp.servers;
      if (Object.keys(config.mcp).length === 0) delete config.mcp;
    }
  } else if (shape === 'vscode') {
    if (config.servers) {
      delete config.servers[MANAGED_SERVER_NAME];
      if (Object.keys(config.servers).length === 0) delete config.servers;
    }
  } else if (config.mcpServers) {
    delete config.mcpServers[MANAGED_SERVER_NAME];
    if (Object.keys(config.mcpServers).length === 0) delete config.mcpServers;
  }
  return config;
}

function installTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  fs.cpSync(source, destination, {
    recursive: true,
    force: true,
    filter: entry => {
      const relative = path.relative(source, entry).split(path.sep).join('/');
      if (!relative) return true;
      return !relative.split('/').some(part =>
        ['node_modules', '.git', '.dist', '.vexolith', 'test-results'].includes(part)
      );
    }
  });
}

function writeMarker(directory, data) {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, MARKER), JSON.stringify(data, null, 2) + '\n');
}

function isManaged(directory, expectedKind) {
  const markerPath = path.join(directory, MARKER);
  if (!fs.existsSync(markerPath)) return false;
  try {
    const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
    if (marker.managedBy !== 'vexolith-installer' || marker.schemaVersion !== 1) return false;
    if (!marker.target || path.resolve(marker.target) !== path.resolve(directory)) return false;
    if (!['skill', 'runtime', 'home'].includes(marker.kind)) return false;
    return !expectedKind || marker.kind === expectedKind;
  } catch {
    return false;
  }
}

module.exports = {
  AGENTS,
  INSTALL_VERSION,
  MARKER,
  expandHome,
  assertSafePathWithin,
  stripJsonComments,
  readJsonConfig,
  writeJsonConfig,
  makeServerEntry,
  addServerEntry,
  removeServerEntry,
  installTree,
  writeMarker,
  isManaged
};
