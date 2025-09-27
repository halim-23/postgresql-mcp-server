# Usage Examples - PostgreSQL MCP Server

This document provides comprehensive examples of using the PostgreSQL MCP Server with various AI agents and applications.

## Quick Start Example

### 1. Basic Setup

```javascript
// Connect to your PostgreSQL database
await callTool('connect_postgres', {
  connection_string: "postgresql://postgres:password@localhost:5432/myapp"
});

// List all tables to explore your database
const tables = await callTool('list_tables', { schema: 'public' });
console.log('Available tables:', tables);
```

## Real-World Use Cases

### E-Commerce Application

```javascript
// 1. Create products table
await callTool('create_table', {
  table_name: 'products',
  columns: [
    { name: 'id', type: 'SERIAL', constraints: 'PRIMARY KEY' },
    { name: 'name', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
    { name: 'description', type: 'TEXT' },
    { name: 'price', type: 'DECIMAL(10,2)', constraints: 'CHECK (price >= 0)' },
    { name: 'stock_quantity', type: 'INTEGER', constraints: 'DEFAULT 0' },
    { name: 'category_id', type: 'INTEGER' },
    { name: 'created_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' }
  ]
});

// 2. Create categories table
await callTool('create_table', {
  table_name: 'categories',
  columns: [
    { name: 'id', type: 'SERIAL', constraints: 'PRIMARY KEY' },
    { name: 'name', type: 'VARCHAR(100)', constraints: 'NOT NULL UNIQUE' },
    { name: 'description', type: 'TEXT' }
  ]
});

// 3. Add some categories
await callTool('insert_data', {
  table_name: 'categories',
  data: { name: 'Electronics', description: 'Electronic devices and accessories' }
});

await callTool('insert_data', {
  table_name: 'categories', 
  data: { name: 'Clothing', description: 'Apparel and fashion items' }
});

// 4. Add products
await callTool('insert_data', {
  table_name: 'products',
  data: {
    name: 'Wireless Headphones',
    description: 'High-quality noise-canceling wireless headphones',
    price: 299.99,
    stock_quantity: 50,
    category_id: 1
  }
});

// 5. Create index for better performance
await callTool('create_index', {
  index_name: 'idx_products_category',
  table_name: 'products',
  columns: ['category_id']
});

// 6. Query products with categories
await callTool('execute_query', {
  query: `
    SELECT p.name, p.price, p.stock_quantity, c.name as category
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.price BETWEEN $1 AND $2
    ORDER BY p.created_at DESC
  `,
  params: [100, 500]
});
```

### User Management System

```javascript
// 1. Create users table with comprehensive fields
await callTool('create_table', {
  table_name: 'users',
  columns: [
    { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()' },
    { name: 'username', type: 'VARCHAR(50)', constraints: 'NOT NULL UNIQUE' },
    { name: 'email', type: 'VARCHAR(255)', constraints: 'NOT NULL UNIQUE' },
    { name: 'password_hash', type: 'VARCHAR(255)', constraints: 'NOT NULL' },
    { name: 'first_name', type: 'VARCHAR(100)' },
    { name: 'last_name', type: 'VARCHAR(100)' },
    { name: 'date_of_birth', type: 'DATE' },
    { name: 'is_active', type: 'BOOLEAN', constraints: 'DEFAULT TRUE' },
    { name: 'last_login', type: 'TIMESTAMP' },
    { name: 'created_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' },
    { name: 'updated_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' }
  ]
});

// 2. Create user roles table
await callTool('create_table', {
  table_name: 'user_roles',
  columns: [
    { name: 'id', type: 'SERIAL', constraints: 'PRIMARY KEY' },
    { name: 'user_id', type: 'UUID', constraints: 'REFERENCES users(id) ON DELETE CASCADE' },
    { name: 'role', type: 'VARCHAR(50)', constraints: 'NOT NULL' },
    { name: 'granted_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' }
  ]
});

// 3. Add users
await callTool('insert_data', {
  table_name: 'users',
  data: {
    username: 'johndoe',
    email: 'john@example.com',
    password_hash: 'hashed_password_here',
    first_name: 'John',
    last_name: 'Doe',
    date_of_birth: '1990-05-15'
  }
});

// 4. Assign roles
await callTool('execute_query', {
  query: `
    INSERT INTO user_roles (user_id, role) 
    SELECT id, $2 FROM users WHERE username = $1
  `,
  params: ['johndoe', 'admin']
});

// 5. Query user with roles
await callTool('execute_query', {
  query: `
    SELECT u.username, u.email, u.first_name, u.last_name, 
           array_agg(ur.role) as roles
    FROM users u
    LEFT JOIN user_roles ur ON u.id = ur.user_id
    WHERE u.is_active = TRUE
    GROUP BY u.id, u.username, u.email, u.first_name, u.last_name
  `
});
```

### Analytics and Reporting

```javascript
// 1. Create events tracking table
await callTool('create_table', {
  table_name: 'user_events',
  columns: [
    { name: 'id', type: 'BIGSERIAL', constraints: 'PRIMARY KEY' },
    { name: 'user_id', type: 'UUID', constraints: 'REFERENCES users(id)' },
    { name: 'event_type', type: 'VARCHAR(100)', constraints: 'NOT NULL' },
    { name: 'event_data', type: 'JSONB' },
    { name: 'ip_address', type: 'INET' },
    { name: 'user_agent', type: 'TEXT' },
    { name: 'created_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' }
  ]
});

// 2. Create indexes for analytics queries
await callTool('create_index', {
  index_name: 'idx_events_user_date',
  table_name: 'user_events',
  columns: ['user_id', 'created_at']
});

await callTool('create_index', {
  index_name: 'idx_events_type_date', 
  table_name: 'user_events',
  columns: ['event_type', 'created_at']
});

// 3. Track user events
await callTool('insert_data', {
  table_name: 'user_events',
  data: {
    user_id: 'user-uuid-here',
    event_type: 'page_view',
    event_data: { page: '/dashboard', referrer: '/login' },
    ip_address: '192.168.1.1'
  }
});

// 4. Generate daily analytics report
await callTool('execute_query', {
  query: `
    SELECT 
      DATE(created_at) as date,
      event_type,
      COUNT(*) as event_count,
      COUNT(DISTINCT user_id) as unique_users
    FROM user_events 
    WHERE created_at >= $1 AND created_at < $2
    GROUP BY DATE(created_at), event_type
    ORDER BY date DESC, event_count DESC
  `,
  params: ['2024-01-01', '2024-02-01']
});

// 5. User engagement metrics
await callTool('execute_query', {
  query: `
    SELECT 
      u.username,
      COUNT(e.id) as total_events,
      COUNT(DISTINCT DATE(e.created_at)) as active_days,
      MAX(e.created_at) as last_activity
    FROM users u
    LEFT JOIN user_events e ON u.id = e.user_id
    WHERE e.created_at >= $1
    GROUP BY u.id, u.username
    HAVING COUNT(e.id) > 0
    ORDER BY total_events DESC
    LIMIT 10
  `,
  params: ['2024-01-01']
});
```

## AI Agent Integration Examples

### Claude Desktop Configuration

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

### Custom Python AI Agent

```python
import subprocess
import json

class PostgreSQLMCP:
    def __init__(self, server_path):
        self.process = subprocess.Popen(
            ['node', server_path],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
    
    def call_tool(self, tool_name, params):
        request = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {
                "name": tool_name,
                "arguments": params
            }
        }
        
        # Send request
        self.process.stdin.write(json.dumps(request) + '\n')
        self.process.stdin.flush()
        
        # Read response
        response = json.loads(self.process.stdout.readline())
        return response
    
    def connect_database(self, connection_string):
        return self.call_tool('connect_postgres', {
            'connection_string': connection_string
        })
    
    def query(self, sql, params=None):
        return self.call_tool('execute_query', {
            'query': sql,
            'params': params or []
        })

# Usage
mcp = PostgreSQLMCP('/path/to/postgresql-mcp-server/src/server.js')
result = mcp.connect_database('postgresql://user:pass@localhost:5432/db')
data = mcp.query('SELECT * FROM users WHERE active = $1', [True])
```

### Node.js Express Integration

```javascript
const express = require('express');
const { spawn } = require('child_process');
const { Client } = require('@modelcontextprotocol/sdk/client');

const app = express();
app.use(express.json());

class DatabaseService {
  constructor() {
    this.mcpClient = null;
    this.setupMCP();
  }
  
  async setupMCP() {
    const serverProcess = spawn('node', [
      '/path/to/postgresql-mcp-server/src/server.js'
    ]);
    
    // Setup MCP client
    this.mcpClient = new Client({
      name: 'express-app',
      version: '1.0.0'
    }, { capabilities: {} });
    
    // Connect to server
    await this.mcpClient.connect(transport);
  }
  
  async connectDB(connectionString) {
    return await this.mcpClient.callTool('connect_postgres', {
      connection_string: connectionString
    });
  }
  
  async getUsers() {
    return await this.mcpClient.callTool('execute_query', {
      query: 'SELECT id, username, email FROM users WHERE is_active = TRUE'
    });
  }
  
  async createUser(userData) {
    return await this.mcpClient.callTool('insert_data', {
      table_name: 'users',
      data: userData
    });
  }
}

const db = new DatabaseService();

// API endpoints
app.get('/api/users', async (req, res) => {
  try {
    const result = await db.getUsers();
    res.json(JSON.parse(result.content[0].text));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const result = await db.createUser(req.body);
    res.json(JSON.parse(result.content[0].text));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

## Advanced Use Cases

### Database Migration Tool

```javascript
// Create migration tracking table
await callTool('create_table', {
  table_name: 'schema_migrations',
  columns: [
    { name: 'version', type: 'VARCHAR(255)', constraints: 'PRIMARY KEY' },
    { name: 'applied_at', type: 'TIMESTAMP', constraints: 'DEFAULT NOW()' }
  ]
});

// Run migration
async function runMigration(version, upQueries) {
  try {
    // Check if migration already applied
    const check = await callTool('execute_query', {
      query: 'SELECT version FROM schema_migrations WHERE version = $1',
      params: [version]
    });
    
    if (JSON.parse(check.content[0].text).rowCount > 0) {
      console.log(`Migration ${version} already applied`);
      return;
    }
    
    // Execute migration queries
    for (const query of upQueries) {
      await callTool('execute_query', { query });
    }
    
    // Mark migration as applied
    await callTool('insert_data', {
      table_name: 'schema_migrations',
      data: { version }
    });
    
    console.log(`Migration ${version} applied successfully`);
  } catch (error) {
    console.error(`Migration ${version} failed:`, error);
  }
}
```

### Real-time Data Processing

```javascript
// Create real-time events table with partitioning
await callTool('execute_query', {
  query: `
    CREATE TABLE IF NOT EXISTS real_time_events (
      id BIGSERIAL,
      event_time TIMESTAMP NOT NULL DEFAULT NOW(),
      event_type VARCHAR(100) NOT NULL,
      data JSONB,
      processed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW()
    ) PARTITION BY RANGE (event_time)
  `
});

// Create daily partitions
await callTool('execute_query', {
  query: `
    CREATE TABLE IF NOT EXISTS events_2024_01_01 
    PARTITION OF real_time_events 
    FOR VALUES FROM ('2024-01-01') TO ('2024-01-02')
  `
});

// Batch process events
async function processEvents(batchSize = 1000) {
  const events = await callTool('execute_query', {
    query: `
      SELECT id, event_type, data 
      FROM real_time_events 
      WHERE processed = FALSE 
      ORDER BY event_time 
      LIMIT $1 
      FOR UPDATE SKIP LOCKED
    `,
    params: [batchSize]
  });
  
  const eventData = JSON.parse(events.content[0].text);
  
  if (eventData.rows.length > 0) {
    // Process events...
    const eventIds = eventData.rows.map(row => row.id);
    
    // Mark as processed
    await callTool('update_data', {
      table_name: 'real_time_events',
      data: { processed: true },
      where_clause: 'id = ANY($1)',
      where_params: [eventIds]
    });
  }
}
```

## Performance Optimization

### Query Performance Analysis

```javascript
// Enable query timing
await callTool('execute_query', {
  query: 'SET track_io_timing = ON'
});

// Analyze slow queries
await callTool('execute_query', {
  query: `
    SELECT query, calls, total_time, mean_time, rows
    FROM pg_stat_statements 
    WHERE mean_time > 1000 
    ORDER BY mean_time DESC 
    LIMIT 10
  `
});

// Check index usage
await callTool('execute_query', {
  query: `
    SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
    FROM pg_stat_user_indexes 
    WHERE idx_scan = 0
    ORDER BY schemaname, tablename
  `
});
```

### Connection Pool Management

```javascript
// Monitor connection pool status
await callTool('get_database_info', {});

// Check active connections
await callTool('execute_query', {
  query: `
    SELECT count(*) as active_connections, 
           max_conn as max_connections,
           (count(*)::float / max_conn::float) * 100 as usage_percentage
    FROM pg_stat_activity, 
         (SELECT setting::int as max_conn FROM pg_settings WHERE name = 'max_connections') sub
  `
});
```

These examples demonstrate the versatility and power of the PostgreSQL MCP Server across different use cases and integration scenarios. The server provides all the tools needed for comprehensive database operations while maintaining security and performance best practices.