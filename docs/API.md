# API Reference - PostgreSQL MCP Server

This document provides detailed information about all available tools in the PostgreSQL MCP Server.

## Tool Overview

The PostgreSQL MCP Server provides 11 comprehensive tools for database operations:

1. [connect_postgres](#connect_postgres) - Database connection
2. [execute_query](#execute_query) - Custom SQL execution
3. [list_tables](#list_tables) - Schema exploration
4. [describe_table](#describe_table) - Table structure analysis
5. [create_table](#create_table) - Table creation
6. [insert_data](#insert_data) - Data insertion
7. [update_data](#update_data) - Data modification
8. [delete_data](#delete_data) - Data removal
9. [create_index](#create_index) - Index management
10. [backup_table](#backup_table) - Table backup
11. [get_database_info](#get_database_info) - Database information

---

## connect_postgres

Connect to a PostgreSQL database using a connection string.

### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `connection_string` | string | Yes | PostgreSQL connection string |

### Connection String Format

```
postgresql://[username[:password]@][host][:port][/database][?param1=value1&...]
```

### Examples

```javascript
// Basic connection
await callTool('connect_postgres', {
  connection_string: "postgresql://postgres:mypassword@localhost:5432/mydb"
});

// SSL connection
await callTool('connect_postgres', {
  connection_string: "postgresql://user:pass@host:5432/db?sslmode=require"
});

// Connection with pool settings
await callTool('connect_postgres', {
  connection_string: "postgresql://user:pass@host:5432/db?max_connections=10"
});
```

### Response

```json
{
  "success": true,
  "message": "Connected to PostgreSQL successfully",
  "serverInfo": {
    "now": "2024-01-15T10:30:00.000Z",
    "version": "PostgreSQL 14.5 on x86_64-linux-gnu",
    "current_database": "mydb",
    "current_user": "postgres"
  }
}
```

### Error Handling

Common connection errors:
- `ECONNREFUSED`: PostgreSQL server not running
- `28P01`: Authentication failed
- `3D000`: Database does not exist

---

## execute_query

Execute any SQL query with support for parameterized queries.

### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `query` | string | Yes | SQL query to execute |
| `params` | array | No | Query parameters (prevents SQL injection) |

### Examples

```javascript
// Simple SELECT
await callTool('execute_query', {
  query: "SELECT * FROM users"
});

// Parameterized query
await callTool('execute_query', {
  query: "SELECT * FROM users WHERE age > $1 AND city = $2",
  params: [25, "New York"]
});

// Complex query with joins
await callTool('execute_query', {
  query: `
    SELECT u.name, p.title, c.name as category
    FROM users u
    JOIN posts p ON u.id = p.author_id
    JOIN categories c ON p.category_id = c.id
    WHERE u.created_at > $1
    ORDER BY p.created_at DESC
    LIMIT $2
  `,
  params: ["2024-01-01", 10]
});

// Data modification
await callTool('execute_query', {
  query: "INSERT INTO users (name, email) VALUES ($1, $2) RETURNING id",
  params: ["John Doe", "john@example.com"]
});
```

### Response

```json
{
  "success": true,
  "rowCount": 5,
  "rows": [
    {"id": 1, "name": "John", "email": "john@example.com"},
    {"id": 2, "name": "Jane", "email": "jane@example.com"}
  ],
  "command": "SELECT",
  "duration": "15ms",
  "fields": [
    {"name": "id", "type": 23},
    {"name": "name", "type": 1043},
    {"name": "email", "type": 1043}
  ]
}
```

---

## list_tables

List all tables in a specific schema.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// List tables in public schema
await callTool('list_tables', {
  schema: "public"
});

// List tables in specific schema
await callTool('list_tables', {
  schema: "analytics"
});
```

### Response

```json
{
  "schema": "public",
  "tables": [
    {
      "table_name": "users",
      "table_type": "BASE TABLE",
      "table_schema": "public"
    },
    {
      "table_name": "posts",
      "table_type": "BASE TABLE", 
      "table_schema": "public"
    }
  ],
  "count": 2
}
```

---

## describe_table

Get detailed information about a table's structure.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
await callTool('describe_table', {
  table_name: "users",
  schema: "public"
});
```

### Response

```json
{
  "table": "public.users",
  "columns": [
    {
      "column_name": "id",
      "data_type": "integer",
      "is_nullable": "NO",
      "column_default": "nextval('users_id_seq'::regclass)",
      "character_maximum_length": null,
      "numeric_precision": 32,
      "numeric_scale": 0,
      "ordinal_position": 1
    },
    {
      "column_name": "name",
      "data_type": "character varying",
      "is_nullable": "NO",
      "column_default": null,
      "character_maximum_length": 255,
      "numeric_precision": null,
      "numeric_scale": null,
      "ordinal_position": 2
    }
  ],
  "columnCount": 2
}
```

---

## create_table

Create a new table with specified columns and constraints.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table to create |
| `columns` | array | Yes | - | Array of column definitions |
| `schema` | string | No | "public" | Schema name |

### Column Definition

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `name` | string | Yes | Column name |
| `type` | string | Yes | PostgreSQL data type |
| `constraints` | string | No | Column constraints |

### Examples

```javascript
await callTool('create_table', {
  table_name: "products",
  columns: [
    {
      name: "id",
      type: "SERIAL",
      constraints: "PRIMARY KEY"
    },
    {
      name: "name",
      type: "VARCHAR(255)",
      constraints: "NOT NULL"
    },
    {
      name: "price",
      type: "DECIMAL(10,2)",
      constraints: "CHECK (price >= 0)"
    },
    {
      name: "created_at",
      type: "TIMESTAMP",
      constraints: "DEFAULT NOW()"
    }
  ]
});
```

### Common Data Types

- **Numeric**: `INTEGER`, `BIGINT`, `DECIMAL(p,s)`, `NUMERIC(p,s)`, `REAL`, `DOUBLE PRECISION`
- **Character**: `CHAR(n)`, `VARCHAR(n)`, `TEXT`
- **Date/Time**: `DATE`, `TIME`, `TIMESTAMP`, `TIMESTAMPTZ`
- **Boolean**: `BOOLEAN`
- **JSON**: `JSON`, `JSONB`
- **Arrays**: `INTEGER[]`, `TEXT[]`, etc.
- **UUID**: `UUID`

---

## insert_data

Insert data into a table with automatic type handling.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table |
| `data` | object | Yes | - | Data as key-value pairs |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// Single record insertion
await callTool('insert_data', {
  table_name: "users",
  data: {
    name: "John Doe",
    email: "john@example.com",
    age: 30,
    is_active: true
  }
});

// Insert with specific data types
await callTool('insert_data', {
  table_name: "orders",
  data: {
    customer_id: 123,
    order_date: "2024-01-15",
    total_amount: 99.99,
    items: ["item1", "item2", "item3"], // Array
    metadata: {"priority": "high", "source": "web"} // JSON
  }
});
```

### Response

```json
{
  "success": true,
  "message": "Data inserted successfully",
  "rowCount": 1,
  "insertedRow": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30,
    "is_active": true,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

---

## update_data

Update existing data with WHERE conditions.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table |
| `data` | object | Yes | - | Data to update as key-value pairs |
| `where_clause` | string | Yes | - | WHERE condition |
| `where_params` | array | No | [] | Parameters for WHERE clause |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// Simple update
await callTool('update_data', {
  table_name: "users",
  data: {
    name: "Jane Doe",
    updated_at: "NOW()"
  },
  where_clause: "id = $1",
  where_params: [1]
});

// Complex update with multiple conditions
await callTool('update_data', {
  table_name: "orders",
  data: {
    status: "completed",
    completed_at: "NOW()"
  },
  where_clause: "status = $1 AND created_at < $2",
  where_params: ["pending", "2024-01-01"]
});
```

### Response

```json
{
  "success": true,
  "message": "Data updated successfully",
  "rowCount": 1,
  "updatedRows": [
    {
      "id": 1,
      "name": "Jane Doe",
      "email": "john@example.com",
      "updated_at": "2024-01-15T10:35:00.000Z"
    }
  ]
}
```

---

## delete_data

Delete data from a table with WHERE conditions.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table |
| `where_clause` | string | Yes | - | WHERE condition |
| `where_params` | array | No | [] | Parameters for WHERE clause |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// Delete specific record
await callTool('delete_data', {
  table_name: "users",
  where_clause: "id = $1",
  where_params: [1]
});

// Delete with complex conditions
await callTool('delete_data', {
  table_name: "logs",
  where_clause: "created_at < $1 AND level = $2",
  where_params: ["2024-01-01", "debug"]
});
```

### Response

```json
{
  "success": true,
  "message": "Data deleted successfully", 
  "rowCount": 1,
  "deletedRows": [
    {
      "id": 1,
      "name": "John Doe",
      "deleted_at": "2024-01-15T10:40:00.000Z"
    }
  ]
}
```

---

## create_index

Create indexes for performance optimization.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `index_name` | string | Yes | - | Name of the index |
| `table_name` | string | Yes | - | Name of the table |
| `columns` | array | Yes | - | Array of column names |
| `unique` | boolean | No | false | Whether index should be unique |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// Simple index
await callTool('create_index', {
  index_name: "idx_users_email",
  table_name: "users",
  columns: ["email"]
});

// Unique index
await callTool('create_index', {
  index_name: "idx_users_username",
  table_name: "users", 
  columns: ["username"],
  unique: true
});

// Composite index
await callTool('create_index', {
  index_name: "idx_orders_customer_date",
  table_name: "orders",
  columns: ["customer_id", "order_date"]
});
```

---

## backup_table

Create a complete backup copy of a table.

### Parameters

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `table_name` | string | Yes | - | Name of the table to backup |
| `backup_name` | string | Yes | - | Name for the backup table |
| `schema` | string | No | "public" | Schema name |

### Examples

```javascript
// Create backup
await callTool('backup_table', {
  table_name: "users",
  backup_name: "users_backup_20240115"
});

// Backup with timestamp
const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '');
await callTool('backup_table', {
  table_name: "critical_data",
  backup_name: `critical_data_backup_${timestamp}`
});
```

---

## get_database_info

Get comprehensive database information.

### Parameters

None required.

### Examples

```javascript
await callTool('get_database_info', {});
```

### Response

```json
{
  "databaseInfo": {
    "version": {
      "version": "PostgreSQL 14.5 on x86_64-linux-gnu"
    },
    "currentDatabase": {
      "database": "myapp"
    },
    "currentUser": {
      "user": "postgres"
    },
    "schemas": [
      {"schema_name": "public"},
      {"schema_name": "analytics"},
      {"schema_name": "logs"}
    ],
    "tableCount": {
      "count": "25"
    },
    "connectionCount": {
      "active_connections": "5"
    }
  },
  "serverTimestamp": "2024-01-15T10:45:00.000Z"
}
```

---

## Error Handling

All tools return structured error responses:

```json
{
  "content": [
    {
      "type": "text",
      "text": "Error executing tool_name: Detailed error message"
    }
  ],
  "isError": true
}
```

### Common Error Types

- **Connection Errors**: Database connection issues
- **SQL Syntax Errors**: Invalid SQL queries
- **Permission Errors**: Insufficient database privileges
- **Constraint Violations**: Foreign key, unique, check constraint violations
- **Type Errors**: Data type mismatches

---

## Best Practices

### Security
- Always use parameterized queries for user input
- Use least-privilege database users
- Enable SSL for production connections

### Performance
- Create appropriate indexes for frequently queried columns
- Use LIMIT clauses for large result sets
- Consider using connection pooling

### Reliability
- Always backup important data before modifications
- Use transactions for multi-step operations
- Implement proper error handling