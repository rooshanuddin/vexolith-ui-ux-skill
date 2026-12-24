#!/usr/bin/env node
'use strict';
const { parseArgs, setup } = require('./cli');
try {
  const options = parseArgs(['setup', ...process.argv.slice(2)]);
  setup(options);
} catch (error) {
  process.stderr.write('ERROR: ' + error.message + '\n');
  process.exitCode = 1;
}
