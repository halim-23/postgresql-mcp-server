# Configuration Examples

This directory contains various configuration examples for different AI agents and MCP clients.

## Claude Desktop

For Claude Desktop application:

```json
{
  "mcpServers": {
    "postgresql": {
      "command": "node",
      "args": ["/path/to/postgresql-mcp-server/src/server.js"],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

## Custom AI Agent (Node.js)

```javascript
const { spawn } = require('child_process');
const { Client } = require('@modelcontextprotocol/sdk/client');

// Spawn the MCP server
const mcpServer = spawn('node', ['/path/to/postgresql-mcp-server/src/server.js']);

// Create MCP client
const client = new Client({
  name: 'my-ai-agent',
  version: '1.0.0'
}, {
  capabilities: {}
});

// Connect and use
client.connect(transport).then(() => {
  // Use the PostgreSQL tools
});
```

## Docker Compose

```yaml
version: '3.8'
services:
  postgresql-mcp:
    image: node:18
    volumes:
      - ./postgresql-mcp-server:/app
    working_dir: /app
    command: npm start
    environment:
      - NODE_ENV=production
      - POSTGRES_CONNECTION_STRING=postgresql://user:pass@db:5432/mydb
  
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: mydb
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
    ports:
      - "5432:5432"
```

## Environment Variables

```bash
# .env file
POSTGRES_CONNECTION_STRING=postgresql://user:pass@localhost:5432/db
NODE_ENV=production
DEBUG=postgresql-mcp:*
```