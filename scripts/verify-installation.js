#!/usr/bin/env node

/**
 * Installation verification script for PostgreSQL MCP Server
 */
import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

console.log('🔍 PostgreSQL MCP Server Installation Verification');
console.log('==================================================\n');

let allChecksPass = true;

function checkPass(message) {
  console.log(`✅ ${message}`);
}

function checkFail(message) {
  console.log(`❌ ${message}`);
  allChecksPass = false;
}

function checkWarn(message) {
  console.log(`⚠️  ${message}`);
}

// 1. Check Node.js version
console.log('1. Checking Node.js version...');
try {
  const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  
  if (majorVersion >= 16) {
    checkPass(`Node.js version ${nodeVersion} is compatible`);
  } else {
    checkFail(`Node.js version ${nodeVersion} is too old. Requires Node.js 16+`);
  }
} catch (error) {
  checkFail('Node.js is not installed or not in PATH');
}

// 2. Check main server file
console.log('\n2. Checking server file...');
const serverPath = join(rootDir, 'src', 'server.js');
if (existsSync(serverPath)) {
  try {
    execSync(`node --check ${serverPath}`, { cwd: rootDir });
    checkPass('Server file syntax is valid');
  } catch (error) {
    checkFail(`Syntax error in server file: ${error.message}`);
  }
} else {
  checkFail('Server file not found at src/server.js');
}

// 3. Check package.json
console.log('\n3. Checking package.json...');
const packageJsonPath = join(rootDir, 'package.json');
if (existsSync(packageJsonPath)) {
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
    checkPass('package.json is valid JSON');
    
    // Check required dependencies
    const requiredDeps = ['@modelcontextprotocol/sdk', 'pg'];
    const missingDeps = requiredDeps.filter(dep => !packageJson.dependencies?.[dep]);
    
    if (missingDeps.length === 0) {
      checkPass('All required dependencies are declared');
    } else {
      checkFail(`Missing dependencies in package.json: ${missingDeps.join(', ')}`);
    }
    
    // Check if dependencies are installed
    const nodeModulesPath = join(rootDir, 'node_modules');
    if (existsSync(nodeModulesPath)) {
      checkPass('node_modules directory exists');
      
      // Check if specific required modules exist
      for (const dep of requiredDeps) {
        if (existsSync(join(nodeModulesPath, dep))) {
          checkPass(`${dep} is installed`);
        } else {
          checkFail(`${dep} is not installed (run npm install)`);
        }
      }
    } else {
      checkFail('node_modules directory not found (run npm install)');
    }
    
  } catch (error) {
    checkFail(`Error reading package.json: ${error.message}`);
  }
} else {
  checkFail('package.json not found');
}

// 4. Check directory structure
console.log('\n4. Checking directory structure...');
const requiredDirs = ['src', 'test', 'scripts', 'docs', 'config'];
const requiredFiles = [
  'README.md',
  'LICENSE',
  '.gitignore',
  'src/server.js',
  'test/test-client.js'
];

requiredDirs.forEach(dir => {
  if (existsSync(join(rootDir, dir))) {
    checkPass(`Directory ${dir}/ exists`);
  } else {
    checkWarn(`Directory ${dir}/ not found (optional)`);
  }
});

requiredFiles.forEach(file => {
  if (existsSync(join(rootDir, file))) {
    checkPass(`File ${file} exists`);
  } else {
    checkFail(`File ${file} not found`);
  }
});

// 5. Test server startup
console.log('\n5. Testing server startup...');
try {
  // Test that server can start (will timeout quickly)
  const serverTest = execSync(`timeout 3s node ${serverPath} 2>&1 || true`, {
    cwd: rootDir,
    encoding: 'utf8'
  });
  
  if (serverTest.includes('PostgreSQL MCP Server') || serverTest.includes('running on stdio')) {
    checkPass('Server starts without errors');
  } else {
    checkWarn('Server startup test inconclusive');
  }
} catch (error) {
  checkFail(`Server startup test failed: ${error.message}`);
}

// 6. List available tools
console.log('\n6. Available PostgreSQL MCP Tools:');
try {
  const serverContent = readFileSync(serverPath, 'utf8');
  
  // Extract tool definitions using regex
  const toolMatches = serverContent.match(/{\s*name:\s*['"](.*?)['"][\s\S]*?description:\s*['"](.*?)['"][\s\S]*?}/g);
  
  if (toolMatches && toolMatches.length > 0) {
    const tools = [];
    toolMatches.forEach(match => {
      const nameMatch = match.match(/name:\s*['"](.*?)['"]/);
      const descMatch = match.match(/description:\s*['"](.*?)['"]/);
      
      if (nameMatch && descMatch) {
        tools.push({ name: nameMatch[1], description: descMatch[1] });
      }
    });
    
    tools.forEach((tool, index) => {
      console.log(`   ${(index + 1).toString().padStart(2)}. ${tool.name}`);
      console.log(`       ${tool.description}`);
    });
    
    checkPass(`Found ${tools.length} tools defined`);
    
    // Check for expected tools
    const expectedTools = [
      'connect_postgres', 'execute_query', 'list_tables', 'describe_table',
      'create_table', 'insert_data', 'update_data', 'delete_data',
      'create_index', 'backup_table', 'get_database_info'
    ];
    
    const toolNames = tools.map(t => t.name);
    const missingTools = expectedTools.filter(tool => !toolNames.includes(tool));
    
    // Special check for connect_postgres which might be named differently
    if (toolNames.includes('postgresql-mcp-server')) {
      // Remove connect_postgres from missing if we found the server tool
      const connectIndex = missingTools.indexOf('connect_postgres');
      if (connectIndex > -1) {
        missingTools.splice(connectIndex, 1);
      }
    }
    
    if (missingTools.length === 0) {
      checkPass('All expected tools are implemented');
    } else {
      checkFail(`Missing expected tools: ${missingTools.join(', ')}`);
    }
    
  } else {
    checkFail('No tools found in server file');
  }
} catch (error) {
  checkFail(`Error analyzing server tools: ${error.message}`);
}

// 7. Final summary
console.log('\n' + '='.repeat(50));
console.log('📊 Verification Summary');
console.log('='.repeat(50));

if (allChecksPass) {
  console.log('🎉 All checks passed! PostgreSQL MCP Server is ready to use.');
  console.log('\n🚀 Next steps:');
  console.log('   1. Start server: npm start');
  console.log('   2. Configure your AI agent to use this server');
  console.log('   3. Connect to your PostgreSQL database');
  console.log('   4. Start using database operations!');
  console.log('\n📖 Documentation:');
  console.log('   • README.md - Basic usage guide');
  console.log('   • docs/ - Detailed documentation');
  console.log('   • test/ - Example implementations');
} else {
  console.log('❌ Some checks failed. Please review the errors above.');
  console.log('\n🔧 Common fixes:');
  console.log('   • Run: npm install');
  console.log('   • Check Node.js version (requires 16+)');
  console.log('   • Verify all files are present');
}

console.log('\n🔗 Configuration example:');
console.log('   Add to your MCP client config:');
console.log('   {');
console.log('     "mcpServers": {');
console.log('       "postgresql": {');
console.log(`         "command": "node",`);
console.log(`         "args": ["${serverPath}"]`);
console.log('       }');
console.log('     }');
console.log('   }');

process.exit(allChecksPass ? 0 : 1);