# Troubleshooting Guide - PostgreSQL MCP Server

This guide helps you resolve common issues when using the PostgreSQL MCP Server.

## Installation Issues

### Node.js Version Compatibility

**Problem**: Server fails to start with version-related errors.

**Solution**: 
```bash
# Check Node.js version
node --version

# Should be 16.0.0 or higher
# Update if necessary
nvm install 16
nvm use 16
```

### Missing Dependencies

**Problem**: `Cannot find module '@modelcontextprotocol/sdk'` or similar errors.

**Solution**:
```bash
# Install dependencies
npm install

# Force reinstall if issues persist
rm -rf node_modules package-lock.json
npm install
```

### Permission Issues

**Problem**: `EACCES: permission denied` when running scripts.

**Solution**:
```bash
# Make scripts executable
chmod +x src/server.js test/test-client.js scripts/verify-installation.js

# Or run setup script
npm run postinstall
```

## Connection Issues

### Database Connection Refused

**Problem**: `Error: connect ECONNREFUSED 127.0.0.1:5432`

**Diagnosis**:
```bash
# Check if PostgreSQL is running
pg_isready -h localhost -p 5432

# Check PostgreSQL status
systemctl status postgresql
# or
brew services list | grep postgresql
```

**Solutions**:
```bash
# Start PostgreSQL service
sudo systemctl start postgresql
# or on macOS
brew services start postgresql

# Check PostgreSQL is listening on correct port
sudo netstat -tlnp | grep 5432
```

### Authentication Failed

**Problem**: `error: password authentication failed for user "postgres"`

**Solutions**:

1. **Reset PostgreSQL password**:
```bash
# Connect as postgres user
sudo -u postgres psql

# Change password
ALTER USER postgres PASSWORD 'newpassword';
\q
```

2. **Check pg_hba.conf configuration**:
```bash
# Find config file location
sudo -u postgres psql -c "SHOW hba_file;"

# Edit the file to ensure authentication method is correct
sudo nano /etc/postgresql/14/main/pg_hba.conf

# Look for line like:
# local   all   postgres   peer
# Change to:
# local   all   postgres   md5
```

3. **Restart PostgreSQL after config changes**:
```bash
sudo systemctl restart postgresql
```

### Database Does Not Exist

**Problem**: `error: database "mydb" does not exist`

**Solution**:
```bash
# Create database
sudo -u postgres createdb mydb

# Or via SQL
sudo -u postgres psql
CREATE DATABASE mydb;
\q
```

### SSL/TLS Issues

**Problem**: `error: no pg_hba.conf entry for host` with SSL connections.

**Solution**:
```bash
# For development, disable SSL requirement
connection_string: "postgresql://user:pass@host:5432/db?sslmode=disable"

# For production, configure SSL properly
connection_string: "postgresql://user:pass@host:5432/db?sslmode=require"
```

## Server Runtime Issues

### Server Not Responding

**Problem**: Server starts but doesn't respond to MCP calls.

**Diagnosis**:
```bash
# Test server startup
timeout 5s npm start

# Check for syntax errors
node --check src/server.js

# Run verification
npm run verify
```

**Solutions**:
1. **Check server logs**:
   - Server logs to stderr, check for error messages
   - Look for "PostgreSQL MCP Server v1.0.0 running on stdio"

2. **Verify MCP client configuration**:
   ```json
   {
     "mcpServers": {
       "postgresql": {
         "command": "node",
         "args": ["/absolute/path/to/src/server.js"]
       }
     }
   }
   ```

### Memory Issues

**Problem**: Server crashes with `JavaScript heap out of memory`.

**Solutions**:
```bash
# Increase Node.js memory limit
node --max-old-space-size=4096 src/server.js

# Or set environment variable
export NODE_OPTIONS="--max-old-space-size=4096"
npm start
```

### Connection Pool Exhaustion

**Problem**: `Error: remaining connection slots are reserved`.

**Diagnosis**:
```javascript
// Check active connections
await callTool('execute_query', {
  query: `
    SELECT count(*) as active_connections 
    FROM pg_stat_activity 
    WHERE state = 'active'
  `
});
```

**Solutions**:
1. **Increase PostgreSQL max_connections**:
```sql
-- Check current setting
SHOW max_connections;

-- Increase limit (requires restart)
ALTER SYSTEM SET max_connections = 200;
SELECT pg_reload_conf();
```

2. **Optimize connection pool**:
   - Reduce pool size if too many connections
   - Implement connection timeouts
   - Close unused connections

## Query Issues

### SQL Syntax Errors

**Problem**: `error: syntax error at or near...`

**Common Solutions**:
1. **Use parameterized queries**:
```javascript
// Wrong
query: `SELECT * FROM users WHERE name = '${userName}'`

// Right
query: "SELECT * FROM users WHERE name = $1",
params: [userName]
```

2. **Check PostgreSQL version compatibility**:
```javascript
// Get PostgreSQL version
await callTool('get_database_info', {});
```

3. **Escape identifiers with double quotes**:
```javascript
// For table/column names with special characters
query: 'SELECT * FROM "user-data" WHERE "first-name" = $1'
```

### Permission Denied on Tables

**Problem**: `ERROR: permission denied for table users`

**Solutions**:
1. **Grant necessary permissions**:
```sql
-- Grant table permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON table_name TO username;

-- Grant all permissions on schema
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO username;

-- Grant sequence permissions (for SERIAL columns)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO username;
```

2. **Check current permissions**:
```sql
-- Check table permissions
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'your_table';

-- Check user roles
SELECT rolname FROM pg_roles WHERE rolname = 'your_username';
```

### Query Timeout

**Problem**: Queries hang or timeout.

**Solutions**:
1. **Set query timeout**:
```javascript
// Configure timeout in connection string
connection_string: "postgresql://user:pass@host:5432/db?statement_timeout=30000"
```

2. **Optimize slow queries**:
```sql
-- Explain query performance
EXPLAIN ANALYZE SELECT * FROM large_table WHERE condition;

-- Add appropriate indexes
CREATE INDEX ON large_table (column_name);
```

3. **Check for locks**:
```sql
-- Check for blocking queries
SELECT blocked_locks.pid AS blocked_pid,
       blocked_activity.usename AS blocked_user,
       blocking_locks.pid AS blocking_pid,
       blocking_activity.usename AS blocking_user,
       blocked_activity.query AS blocked_statement
FROM pg_catalog.pg_locks blocked_locks
JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_catalog.pg_locks blocking_locks ON blocking_locks.locktype = blocked_locks.locktype
JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
```

## Data Issues

### Data Type Mismatch

**Problem**: `ERROR: invalid input syntax for type...`

**Solutions**:
1. **Check data types**:
```javascript
// Describe table to see expected types
await callTool('describe_table', {
  table_name: 'your_table'
});
```

2. **Cast values appropriately**:
```javascript
// For dates
data: { created_at: new Date().toISOString() }

// For JSON
data: { metadata: JSON.stringify({key: 'value'}) }

// For arrays
data: { tags: ['tag1', 'tag2'] }
```

### Foreign Key Violations

**Problem**: `ERROR: insert or update on table violates foreign key constraint`

**Solutions**:
1. **Check referenced data exists**:
```javascript
await callTool('execute_query', {
  query: 'SELECT id FROM parent_table WHERE id = $1',
  params: [foreign_key_value]
});
```

2. **Insert in correct order**:
```javascript
// Insert parent record first
await callTool('insert_data', {
  table_name: 'categories',
  data: { name: 'Electronics' }
});

// Then child record
await callTool('insert_data', {
  table_name: 'products', 
  data: { name: 'Phone', category_id: 1 }
});
```

### Unique Constraint Violations

**Problem**: `ERROR: duplicate key value violates unique constraint`

**Solutions**:
1. **Use ON CONFLICT clause**:
```javascript
await callTool('execute_query', {
  query: `
    INSERT INTO users (username, email) 
    VALUES ($1, $2) 
    ON CONFLICT (username) 
    DO UPDATE SET email = EXCLUDED.email
  `,
  params: ['johndoe', 'new@email.com']
});
```

2. **Check for existing data**:
```javascript
const existing = await callTool('execute_query', {
  query: 'SELECT id FROM users WHERE username = $1',
  params: ['johndoe']
});

if (JSON.parse(existing.content[0].text).rowCount === 0) {
  // Insert new user
}
```

## Performance Issues

### Slow Query Performance

**Diagnosis**:
```sql
-- Enable query logging
SET log_statement = 'all';
SET log_duration = on;

-- Check slow queries
SELECT query, mean_time, calls 
FROM pg_stat_statements 
WHERE mean_time > 100 
ORDER BY mean_time DESC;
```

**Solutions**:
1. **Add indexes**:
```javascript
await callTool('create_index', {
  index_name: 'idx_users_email',
  table_name: 'users',
  columns: ['email']
});
```

2. **Optimize queries**:
```javascript
// Use LIMIT for large result sets
query: "SELECT * FROM large_table ORDER BY created_at DESC LIMIT 100"

// Use specific columns instead of *
query: "SELECT id, name, email FROM users WHERE active = true"
```

### High Memory Usage

**Solutions**:
1. **Reduce result set size**:
```javascript
// Paginate results
await callTool('execute_query', {
  query: 'SELECT * FROM table ORDER BY id LIMIT $1 OFFSET $2',
  params: [50, page * 50]
});
```

2. **Process data in batches**:
```javascript
async function processBatch(offset, batchSize) {
  const results = await callTool('execute_query', {
    query: 'SELECT * FROM large_table LIMIT $1 OFFSET $2',
    params: [batchSize, offset]
  });
  
  // Process batch
  return JSON.parse(results.content[0].text).rows;
}
```

## Debugging Tips

### Enable Debug Logging

```bash
# Set debug environment variable
DEBUG=postgresql-mcp:* npm start

# Or in your application
process.env.DEBUG = 'postgresql-mcp:*';
```

### Test Individual Components

```bash
# Test database connection separately
psql "postgresql://user:pass@host:5432/db" -c "SELECT version();"

# Test MCP server startup
timeout 5s npm start

# Run verification tests
npm run verify

# Run integration tests
npm test
```

### Monitor System Resources

```bash
# Check memory usage
free -h

# Check disk space
df -h

# Monitor PostgreSQL processes
ps aux | grep postgres

# Check PostgreSQL logs
tail -f /var/log/postgresql/postgresql-14-main.log
```

## Getting Help

If you continue to experience issues:

1. **Check the logs** - Both Node.js and PostgreSQL logs
2. **Run diagnostics** - Use `npm run verify` and `npm test`
3. **Search issues** - Check [GitHub Issues](https://github.com/halim-23/postgresql-mcp-server/issues)
4. **Create minimal reproduction** - Isolate the problem
5. **Report the issue** - Include:
   - Operating system and version
   - Node.js version
   - PostgreSQL version
   - Complete error messages
   - Steps to reproduce
   - Expected vs actual behavior

## Recovery Procedures

### Reset to Clean State

```bash
# 1. Stop the server
# Kill any running processes

# 2. Clear connections
sudo -u postgres psql -c "
  SELECT pg_terminate_backend(pid)
  FROM pg_stat_activity 
  WHERE datname = 'your_database' AND pid <> pg_backend_pid();
"

# 3. Restart PostgreSQL
sudo systemctl restart postgresql

# 4. Reinstall MCP server
rm -rf node_modules package-lock.json
npm install
npm run verify
```

### Backup and Restore

```bash
# Create backup before troubleshooting
pg_dump your_database > backup.sql

# Restore if needed
psql your_database < backup.sql
```