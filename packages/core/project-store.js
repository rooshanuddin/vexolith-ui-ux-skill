'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { createProject, validateProject, migrateProject } = require('./contracts');

const pendingWrites = new Map();

function safeId(id) {
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(id)) {
    throw new TypeError('project id must be a lowercase alphanumeric slug');
  }
  return id;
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
