#!/usr/bin/env node

/**
 * Setup script for PostgreSQL MCP Server
 */
import { existsSync, chmodSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🚀 Setting up PostgreSQL MCP Server...');

// Make scripts executable
const scriptsToMakeExecutable = [
  'src/server.js',
  'test/test-client.js', 
  'scripts/verify-installation.js'
];

scriptsToMakeExecutable.forEach(script => {
  const scriptPath = join(rootDir, script);
  if (existsSync(scriptPath)) {
    try {
      chmodSync(scriptPath, '755');
      console.log(`✅ Made ${script} executable`);
    } catch (error) {
      console.log(`⚠️  Could not make ${script} executable: ${error.message}`);
    }
  } else {
    console.log(`⚠️  Script ${script} not found`);
  }
});

console.log('✅ Setup completed!');
console.log('\nNext steps:');
console.log('  1. Run: npm run verify');
console.log('  2. Run: npm test');
console.log('  3. Run: npm start');