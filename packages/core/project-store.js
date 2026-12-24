'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { createProject, validateProject, migrateProject, addArtifact } = require('./contracts');
const { validateBusinessVisualDNA } = require('./business-visual-dna');

const pendingWrites = new Map();

function safeId(id) {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)) {
    throw new TypeError('project id must be a lowercase alphanumeric slug');
  }
  return id;
}

function isWithinDirectory(root, target) {
  const relative = path.relative(root, target);
  return !!relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

async function ensureArtifactDirectory(projectRoot, directory, create = false) {
  const lexicalRelative = path.relative(projectRoot, directory);
  if (!isWithinDirectory(projectRoot, directory)) throw new Error('Business Visual DNA artifact directory escaped the project root');
  let current = projectRoot;
  for (const segment of lexicalRelative.split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    let stat;
    try { stat = await fs.lstat(current); }
    catch (error) {
      if (error.code !== 'ENOENT' || !create) throw error;
      await fs.mkdir(current);
      stat = await fs.lstat(current);
    }
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Business Visual DNA artifact directory contains a symlink or non-directory path component');
  }
  const rootReal = await fs.realpath(projectRoot);
  const directoryReal = await fs.realpath(directory);
  if (!isWithinDirectory(rootReal, directoryReal)) throw new Error('Business Visual DNA artifact directory resolves outside the project root');
  return directoryReal;
}

async function withLock(id, operation) {
  const previous = pendingWrites.get(id) || Promise.resolve();
  const current = previous.catch(() => undefined).then(operation);
  pendingWrites.set(id, current);
  try {
    return await current;
  } finally {
    if (pendingWrites.get(id) === current) pendingWrites.delete(id);
  }
}

class ProjectStore {
  constructor(projectRoot) {
    if (!projectRoot) throw new TypeError('projectRoot is required');
    this.projectRoot = path.resolve(projectRoot);
    this.storeDir = path.join(this.projectRoot, '.vexolith', 'projects');
  }

  async init() {
    await fs.mkdir(this.storeDir, { recursive: true });
    return this;
  }

  fileFor(id) {
    return path.join(this.storeDir, safeId(id) + '.json');
  }

  async read(id) {
    const file = this.fileFor(id);
    let raw;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }

    let project;
    try {
      project = JSON.parse(raw);
    } catch (error) {
      throw new Error('project state is corrupt at ' + file + ': ' + error.message);
    }
    const migrated = migrateProject(project);
    if (migrated.schemaVersion !== project.schemaVersion) await this.write(migrated);
    return migrated;
  }

  async write(project) {
    validateProject(project);
    await this.init();
    const destination = this.fileFor(project.id);
    const temporary = destination + '.' + process.pid + '.' + crypto.randomUUID() + '.tmp';

    try {
      await fs.writeFile(temporary, JSON.stringify(project, null, 2) + '\n', {
        encoding: 'utf8',
        flag: 'wx'
      });
      await fs.rename(temporary, destination);
    } catch (error) {
      await fs.rm(temporary, { force: true }).catch(() => undefined);
      throw error;
    }
    return project;
  }

  async create(input, options = {}) {
    const project = createProject(input, options);
    return withLock(project.id, async () => {
      const existing = await this.read(project.id);
      if (existing) throw new Error('project already exists: ' + project.id);
      return this.write(project);
    });
  }

  async get(id) {
    return this.read(id);
  }


  async saveBusinessVisualDNA(id, document) {
    safeId(id);
    if (!document || typeof document !== 'object' || Array.isArray(document)) {
      throw new TypeError('business visual DNA document must be an object');
    }
    if (document.projectId && document.projectId !== id) {
      throw new Error('business visual DNA projectId does not match project');
    }
    return withLock(id, async () => {
      const current = await this.read(id);
      if (!current) throw new Error('project not found: ' + id);
      const nextDocument = JSON.parse(JSON.stringify(document));
      nextDocument.projectId = id;
      nextDocument.updatedAt = new Date().toISOString();
      const validation = validateBusinessVisualDNA(nextDocument, { projectRoot: this.projectRoot });
      if (!validation.valid) {
        throw new Error('business visual DNA is invalid: ' + validation.errors.join('; '));
      }

      const relativePath = 'docs/vexolith/' + id + '/business-visual-dna.json';
      const destination = path.resolve(this.projectRoot, relativePath);
      await ensureArtifactDirectory(this.projectRoot, path.dirname(destination), true);
      try {
        const existing = await fs.lstat(destination);
        if (existing.isSymbolicLink() || !existing.isFile()) throw new Error('Business Visual DNA artifact destination must be a regular file, not a symlink or directory');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      const temporary = destination + '.' + process.pid + '.' + crypto.randomUUID() + '.tmp';
      try {
        await fs.writeFile(temporary, JSON.stringify(nextDocument, null, 2) + '\n', {
          encoding: 'utf8',
          flag: 'wx'
        });
        await fs.rename(temporary, destination);
      } catch (error) {
        await fs.rm(temporary, { force: true }).catch(() => undefined);
        throw error;
      }

      const nextProject = addArtifact(current, 'businessVisualDNA', relativePath);
      nextProject.updatedAt = nextDocument.updatedAt;
      await this.write(nextProject);
      return nextDocument;
    });
  }

  async getBusinessVisualDNA(id) {
    const project = await this.read(id);
    if (!project) return null;
    const relativePath = project.artifacts.businessVisualDNA;
    if (!relativePath) return null;
    if (typeof relativePath !== 'string' || relativePath.startsWith('/') ||
        relativePath.includes('..') || relativePath.includes('\\')) {
      throw new Error('business visual DNA artifact path is unsafe');
    }
    const expectedPath = ['docs', 'vexolith', id, 'business-visual-dna.json'].join('/');
    if (relativePath !== expectedPath) throw new Error('business visual DNA artifact path does not match the project-scoped location');
    const destination = path.resolve(this.projectRoot, ...expectedPath.split('/'));
    await ensureArtifactDirectory(this.projectRoot, path.dirname(destination), false);
    let destinationStat;
    try { destinationStat = await fs.lstat(destination); }
    catch (error) {
      if (error.code === 'ENOENT') throw new Error('business visual DNA artifact is missing: ' + destination);
      throw error;
    }
    if (destinationStat.isSymbolicLink() || !destinationStat.isFile()) throw new Error('business visual DNA artifact must be a regular file, not a symlink or directory');
    let raw;
    try {
      raw = await fs.readFile(destination, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error('business visual DNA artifact is missing: ' + destination);
      throw error;
    }
    let document;
    try {
      document = JSON.parse(raw);
    } catch (error) {
      throw new Error('business visual DNA artifact is corrupt: ' + error.message);
    }
    if (!document || document.projectId !== id) {
      throw new Error('business visual DNA artifact belongs to a different project');
    }
    const validation = validateBusinessVisualDNA(document, { projectRoot: this.projectRoot });
    if (!validation.valid) {
      throw new Error('business visual DNA artifact is invalid: ' + validation.errors.join('; '));
    }
    return document;
  }

  async list(options = {}) {
    await this.init();
    const entries = await fs.readdir(this.storeDir, { withFileTypes: true });
    const records = [];
    const errors = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const id = entry.name.slice(0, -5);
      try {
        const project = await this.read(id);
        if (!project) continue;
        if (options.vertical && project.vertical !== options.vertical) continue;
        if (options.phase && project.phase !== options.phase) continue;
        records.push(project);
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }
    records.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const limit = options.limit === undefined ? 100 : Number(options.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
      throw new TypeError('limit must be an integer between 1 and 500');
    }
    return { projects: records.slice(0, limit), errors };
  }

  async update(id, mutator) {
    safeId(id);
    if (typeof mutator !== 'function') throw new TypeError('mutator must be a function');
    return withLock(id, async () => {
      const current = await this.read(id);
      if (!current) throw new Error('project not found: ' + id);
      const draft = JSON.parse(JSON.stringify(current));
      const result = await mutator(draft);
      const next = result === undefined ? draft : result;
      if (next.id !== id) throw new Error('project id is immutable');
      next.updatedAt = new Date().toISOString();
      validateProject(next);
      return this.write(next);
    });
  }
}

module.exports = { ProjectStore, safeId };
