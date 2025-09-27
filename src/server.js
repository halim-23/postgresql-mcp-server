#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import pkg from 'pg';
const { Pool } = pkg;

/**
 * PostgreSQL MCP Server
 * 
 * A comprehensive Model Context Protocol server for PostgreSQL database operations.
 * Provides full CRUD capabilities, schema management, and database utilities
 * for AI agents and applications.
 * 
 * @author PostgreSQL MCP Server Team
 * @version 1.0.0
 * @license MIT
 */
class PostgreSQLMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'postgresql-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.pool = null;
    this.isConnected = false;
    this.setupHandlers();
  }

  /**
   * Connect to PostgreSQL database with connection pooling
   * @param {string} connectionString - PostgreSQL connection string
   * @returns {Promise<Object>} Connection result
   */
  async connect(connectionString) {
    try {
      if (this.pool) {
        await this.pool.end();
      }

      this.pool = new Pool({
        connectionString: connectionString,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
        ssl: connectionString.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
      });
      
      // Test connection
      const client = await this.pool.connect();
      const result = await client.query('SELECT NOW(), version(), current_database(), current_user');
      client.release();
      
      this.isConnected = true;
      
      return { 
        success: true, 
        message: 'Connected to PostgreSQL successfully',
        serverInfo: result.rows[0]
      };
    } catch (error) {
      this.isConnected = false;
      return { 
        success: false, 
        error: error.message,
        code: error.code
      };
    }
  }

  /**
   * Setup request handlers for all MCP tools
   */
  setupHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'connect_postgres',
            description: 'Connect to PostgreSQL database using connection string',
            inputSchema: {
              type: 'object',
              properties: {
                connection_string: {
                  type: 'string',
                  description: 'PostgreSQL connection string (e.g., postgresql://user:password@host:port/database?sslmode=require)',
                },
              },
              required: ['connection_string'],
            },
          },
          {
            name: 'execute_query',
            description: 'Execute any SQL query (SELECT, INSERT, UPDATE, DELETE, DDL, etc.)',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: 'SQL query to execute',
                },
                params: {
                  type: 'array',
                  description: 'Query parameters for parameterized queries (prevents SQL injection)',
                  items: {
                    type: ['string', 'number', 'boolean', 'null'],
                  },
                },
              },
              required: ['query'],
            },
          },
          {
            name: 'list_tables',
            description: 'List all tables in the specified schema',
            inputSchema: {
              type: 'object',
              properties: {
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
            },
          },
          {
            name: 'describe_table',
            description: 'Get detailed information about a table structure including columns, types, and constraints',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table to describe',
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name'],
            },
          },
          {
            name: 'create_table',
            description: 'Create a new table with specified columns and constraints',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table to create',
                },
                columns: {
                  type: 'array',
                  description: 'Array of column definitions',
                  items: {
                    type: 'object',
                    properties: {
                      name: { 
                        type: 'string',
                        description: 'Column name'
                      },
                      type: { 
                        type: 'string',
                        description: 'PostgreSQL data type (e.g., VARCHAR(255), INTEGER, TIMESTAMP)'
                      },
                      constraints: { 
                        type: 'string',
                        description: 'Column constraints (e.g., NOT NULL, PRIMARY KEY, DEFAULT value)'
                      },
                    },
                    required: ['name', 'type'],
                  },
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name', 'columns'],
            },
          },
          {
            name: 'insert_data',
            description: 'Insert data into a table with automatic type handling',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table',
                },
                data: {
                  type: 'object',
                  description: 'Data to insert as key-value pairs (column_name: value)',
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name', 'data'],
            },
          },
          {
            name: 'update_data',
            description: 'Update data in a table with WHERE conditions',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table',
                },
                data: {
                  type: 'object',
                  description: 'Data to update as key-value pairs (column_name: new_value)',
                },
                where_clause: {
                  type: 'string',
                  description: 'WHERE clause condition (use $1, $2, etc. for parameters)',
                },
                where_params: {
                  type: 'array',
                  description: 'Parameters for WHERE clause',
                  items: {
                    type: ['string', 'number', 'boolean', 'null'],
                  },
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name', 'data', 'where_clause'],
            },
          },
          {
            name: 'delete_data',
            description: 'Delete data from a table with WHERE conditions',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table',
                },
                where_clause: {
                  type: 'string',
                  description: 'WHERE clause condition (use $1, $2, etc. for parameters)',
                },
                where_params: {
                  type: 'array',
                  description: 'Parameters for WHERE clause',
                  items: {
                    type: ['string', 'number', 'boolean', 'null'],
                  },
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name', 'where_clause'],
            },
          },
          {
            name: 'create_index',
            description: 'Create an index on table columns for performance optimization',
            inputSchema: {
              type: 'object',
              properties: {
                index_name: {
                  type: 'string',
                  description: 'Name of the index to create',
                },
                table_name: {
                  type: 'string',
                  description: 'Name of the table',
                },
                columns: {
                  type: 'array',
                  description: 'Array of column names to include in the index',
                  items: { type: 'string' },
                },
                unique: {
                  type: 'boolean',
                  description: 'Whether the index should enforce uniqueness',
                  default: false,
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['index_name', 'table_name', 'columns'],
            },
          },
          {
            name: 'backup_table',
            description: 'Create a complete backup copy of a table',
            inputSchema: {
              type: 'object',
              properties: {
                table_name: {
                  type: 'string',
                  description: 'Name of the table to backup',
                },
                backup_name: {
                  type: 'string',
                  description: 'Name for the backup table',
                },
                schema: {
                  type: 'string',
                  description: 'Schema name (default: public)',
                  default: 'public',
                },
              },
              required: ['table_name', 'backup_name'],
            },
          },
          {
            name: 'get_database_info',
            description: 'Get comprehensive database information including version, schemas, and statistics',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        if (!this.isConnected && name !== 'connect_postgres') {
          throw new McpError(
            ErrorCode.InternalError,
            'Not connected to PostgreSQL database. Please use the connect_postgres tool first.'
          );
        }

        switch (name) {
          case 'connect_postgres':
            return await this.handleConnect(args);
          case 'execute_query':
            return await this.handleExecuteQuery(args);
          case 'list_tables':
            return await this.handleListTables(args);
          case 'describe_table':
            return await this.handleDescribeTable(args);
          case 'create_table':
            return await this.handleCreateTable(args);
          case 'insert_data':
            return await this.handleInsertData(args);
          case 'update_data':
            return await this.handleUpdateData(args);
          case 'delete_data':
            return await this.handleDeleteData(args);
          case 'create_index':
            return await this.handleCreateIndex(args);
          case 'backup_table':
            return await this.handleBackupTable(args);
          case 'get_database_info':
            return await this.handleGetDatabaseInfo(args);
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${name}`
            );
        }
      } catch (error) {
        console.error(`Error executing ${name}:`, error);
        return {
          content: [
            {
              type: 'text',
              text: `Error executing ${name}: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  // Handler implementations
  async handleConnect(args) {
    const result = await this.connect(args.connection_string);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  async handleExecuteQuery(args) {
    const client = await this.pool.connect();
    try {
      const startTime = Date.now();
      const result = await client.query(args.query, args.params || []);
      const duration = Date.now() - startTime;
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              rowCount: result.rowCount,
              rows: result.rows,
              command: result.command,
              duration: `${duration}ms`,
              fields: result.fields?.map(f => ({ name: f.name, type: f.dataTypeID }))
            }, null, 2),
          },
        ],
      };
    } catch (error) {
      throw new McpError(ErrorCode.InternalError, `Query execution failed: ${error.message}`);
    } finally {
      client.release();
    }
  }

  async handleListTables(args) {
    const schema = args.schema || 'public';
    const query = `
      SELECT 
        table_name,
        table_type,
        table_schema
      FROM information_schema.tables 
      WHERE table_schema = $1
      ORDER BY table_name
    `;
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query, [schema]);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              schema: schema,
              tables: result.rows,
              count: result.rowCount
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleDescribeTable(args) {
    const schema = args.schema || 'public';
    const query = `
      SELECT 
        column_name,
        data_type,
        is_nullable,
        column_default,
        character_maximum_length,
        numeric_precision,
        numeric_scale,
        ordinal_position
      FROM information_schema.columns 
      WHERE table_schema = $1 AND table_name = $2
      ORDER BY ordinal_position
    `;
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query, [schema, args.table_name]);
      
      if (result.rowCount === 0) {
        throw new McpError(ErrorCode.InternalError, `Table ${schema}.${args.table_name} not found`);
      }
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              table: `${schema}.${args.table_name}`,
              columns: result.rows,
              columnCount: result.rowCount
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleCreateTable(args) {
    const schema = args.schema || 'public';
    const tableName = `"${schema}"."${args.table_name}"`;
    
    const columnDefinitions = args.columns.map(col => {
      return `"${col.name}" ${col.type} ${col.constraints || ''}`.trim();
    }).join(',\n  ');
    
    const query = `CREATE TABLE ${tableName} (\n  ${columnDefinitions}\n)`;
    
    const client = await this.pool.connect();
    try {
      await client.query(query);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: `Table ${tableName} created successfully`,
              query: query
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleInsertData(args) {
    const schema = args.schema || 'public';
    const tableName = `"${schema}"."${args.table_name}"`;
    
    const columns = Object.keys(args.data);
    const values = Object.values(args.data);
    const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
    
    const query = `INSERT INTO ${tableName} (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${placeholders}) RETURNING *`;
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query, values);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: 'Data inserted successfully',
              rowCount: result.rowCount,
              insertedRow: result.rows[0]
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleUpdateData(args) {
    const schema = args.schema || 'public';
    const tableName = `"${schema}"."${args.table_name}"`;
    
    const columns = Object.keys(args.data);
    const values = Object.values(args.data);
    const setClause = columns.map((col, i) => `"${col}" = $${i + 1}`).join(', ');
    
    // Adjust parameter indices for WHERE clause
    const whereParamOffset = values.length;
    const adjustedWhereClause = args.where_clause.replace(/\$(\d+)/g, (match, num) => {
      return `$${parseInt(num) + whereParamOffset}`;
    });
    
    const query = `UPDATE ${tableName} SET ${setClause} WHERE ${adjustedWhereClause} RETURNING *`;
    const allParams = [...values, ...(args.where_params || [])];
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query, allParams);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: 'Data updated successfully',
              rowCount: result.rowCount,
              updatedRows: result.rows
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleDeleteData(args) {
    const schema = args.schema || 'public';
    const tableName = `"${schema}"."${args.table_name}"`;
    
    const query = `DELETE FROM ${tableName} WHERE ${args.where_clause} RETURNING *`;
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query, args.where_params || []);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: 'Data deleted successfully',
              rowCount: result.rowCount,
              deletedRows: result.rows
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleCreateIndex(args) {
    const schema = args.schema || 'public';
    const tableName = `"${schema}"."${args.table_name}"`;
    const uniqueKeyword = args.unique ? 'UNIQUE' : '';
    
    const query = `CREATE ${uniqueKeyword} INDEX "${args.index_name}" ON ${tableName} (${args.columns.map(c => `"${c}"`).join(', ')})`;
    
    const client = await this.pool.connect();
    try {
      await client.query(query);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: `Index ${args.index_name} created successfully on ${tableName}`,
              query: query
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleBackupTable(args) {
    const schema = args.schema || 'public';
    const sourceTable = `"${schema}"."${args.table_name}"`;
    const backupTable = `"${schema}"."${args.backup_name}"`;
    
    const query = `CREATE TABLE ${backupTable} AS SELECT * FROM ${sourceTable}`;
    
    const client = await this.pool.connect();
    try {
      const result = await client.query(query);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              message: `Table ${sourceTable} backed up to ${backupTable} successfully`,
              query: query
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  async handleGetDatabaseInfo(args) {
    const queries = {
      version: 'SELECT version() as version',
      currentDatabase: 'SELECT current_database() as database',
      currentUser: 'SELECT current_user as user',
      schemas: 'SELECT schema_name FROM information_schema.schemata WHERE schema_name NOT IN (\'information_schema\', \'pg_catalog\', \'pg_toast\') ORDER BY schema_name',
      tableCount: 'SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema NOT IN (\'information_schema\', \'pg_catalog\')',
      connectionCount: 'SELECT count(*) as active_connections FROM pg_stat_activity',
    };
    
    const client = await this.pool.connect();
    try {
      const info = {};
      
      for (const [key, query] of Object.entries(queries)) {
        try {
          const result = await client.query(query);
          info[key] = key === 'schemas' ? result.rows : result.rows[0];
        } catch (error) {
          info[key] = { error: error.message };
        }
      }
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              databaseInfo: info,
              serverTimestamp: new Date().toISOString()
            }, null, 2),
          },
        ],
      };
    } finally {
      client.release();
    }
  }

  /**
   * Start the MCP server
   */
  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    
    // Log to stderr so it doesn't interfere with MCP communication
    console.error('PostgreSQL MCP Server v1.0.0 running on stdio');
    console.error('Ready to accept connections...');
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    if (this.pool) {
      await this.pool.end();
      console.error('Database connection pool closed');
    }
  }
}

// Handle process termination gracefully
const server = new PostgreSQLMCPServer();

process.on('SIGINT', async () => {
  console.error('\nReceived SIGINT, shutting down gracefully...');
  await server.shutdown();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.error('\nReceived SIGTERM, shutting down gracefully...');
  await server.shutdown();
  process.exit(0);
});

// Start the server
server.run().catch((error) => {
  console.error('Failed to start PostgreSQL MCP Server:', error);
  process.exit(1);
});