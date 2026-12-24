#!/usr/bin/env node
'use strict';
const { parseArgs, doctor } = require('./cli');
try {
  const options = parseArgs(['doctor', ...process.argv.slice(2)]);
  doctor(options);
} catch (error) {
  process.stderr.write('ERROR: ' + error.message + '\n');
  process.exitCode = 1;
}
