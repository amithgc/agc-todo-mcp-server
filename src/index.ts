#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { TodoManager } from './todoManager.js';
import { DateUtils } from './dateUtils.js';
import { AddTodoInput, UpdateTodoInput, SearchTodoInput } from './types.js';

interface ServerConfig {
  todoFilePath?: string;
}

class TodoMCPServer {
  private server: Server;
  private todoManager: TodoManager;

  constructor(config: ServerConfig = {}) {
    this.server = new Server(
      {
        name: 'agc-todo-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );
    
    this.todoManager = new TodoManager(config.todoFilePath);
    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'add_todo',
            description: 'Add a new todo item to DO or GET_DONE list',
            inputSchema: {
              type: 'object',
              properties: {
                description: {
                  type: 'string',
                  description: 'The todo description'
                },
                list: {
                  type: 'string',
                  enum: ['do', 'getDone'],
                  description: 'Which list to add to (do for your tasks, getDone for follow-ups)'
                },
                owner: {
                  type: 'string',
                  description: 'Task owner (defaults to current user for DO list)'
                },
                eta: {
                  type: 'string',
                  description: 'Due date (supports formats like "tomorrow", "12th Sep", or ISO date)'
                }
              },
              required: ['description', 'list']
            }
          },
          {
            name: 'search_todos',
            description: 'Search todos by various criteria',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: 'Search query (can include owner name, date references like "today", "tomorrow")'
                },
                list: {
                  type: 'string',
                  enum: ['do', 'getDone', 'completed'],
                  description: 'Specific list to search in'
                }
              },
              required: []
            }
          },
          {
            name: 'mark_complete',
            description: 'Mark a todo as completed',
            inputSchema: {
              type: 'object',
              properties: {
                id: {
                  type: 'number',
                  description: 'Todo ID to mark as complete (e.g., 1, 2, 3)'
                }
              },
              required: ['id']
            }
          },
          {
            name: 'update_todo',
            description: 'Update todo details or add comments',
            inputSchema: {
              type: 'object',
              properties: {
                id: {
                  type: 'number',
                  description: 'Todo ID to update (e.g., 1, 2, 3)'
                },
                comment: {
                  type: 'string',
                  description: 'Add a comment/update to the todo'
                },
                description: {
                  type: 'string',
                  description: 'Update the description'
                },
                eta: {
                  type: 'string',
                  description: 'Update the due date'
                },
                owner: {
                  type: 'string',
                  description: 'Update the owner'
                }
              },
              required: ['id']
            }
          },
          {
            name: 'get_my_tasks',
            description: 'Get all tasks from the DO list',
            inputSchema: {
              type: 'object',
              properties: {
                filter: {
                  type: 'string',
                  description: 'Optional filter like "today", "tomorrow", or "today and tomorrow"'
                }
              },
              required: []
            }
          },
          {
            name: 'view_task',
            description: 'View detailed information about a specific task, including all comments with timestamps',
            inputSchema: {
              type: 'object',
              properties: {
                id: {
                  type: 'number',
                  description: 'Task ID to view details (e.g., 1, 2, 3)'
                }
              },
              required: ['id']
            }
          },
          {
            name: 'get_follow_ups',
            description: 'Get all tasks from the GET_DONE list (tasks to follow up on)',
            inputSchema: {
              type: 'object',
              properties: {
                filter: {
                  type: 'string',
                  description: 'Optional filter like "today", "tomorrow", or owner name'
                }
              },
              required: []
            }
          }
        ]
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'add_todo':
            return await this.handleAddTodo(args);
          case 'search_todos':
            return await this.handleSearchTodos(args);
          case 'mark_complete':
            return await this.handleMarkComplete(args);
          case 'update_todo':
            return await this.handleUpdateTodo(args);
          case 'get_my_tasks':
            return await this.handleGetMyTasks(args);
          case 'get_follow_ups':
            return await this.handleGetFollowUps(args);
          case 'view_task':
            return await this.handleViewTask(args);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
          ]
        };
      }
    });
  }

  private async handleAddTodo(args: any) {
    const input: AddTodoInput = {
      description: args.description,
      list: args.list,
      owner: args.owner,
      eta: args.eta ? DateUtils.parseRelativeDate(args.eta) : DateUtils.getCurrentDateOnly()
    };

    const todo = this.todoManager.addTodo(input);
    
    return {
      content: [
        {
          type: 'text',
          text: `Todo added successfully!\nID: ${todo.id}\nDescription: ${todo.description}\nList: ${input.list.toUpperCase()}\nOwner: ${todo.owner}\nETA: ${todo.eta ? DateUtils.formatDate(todo.eta) : 'Not set'}`
        }
      ]
    };
  }

  private async handleSearchTodos(args: any) {
    const query = args.query || '';
    const searchInput: SearchTodoInput = {
      list: args.list
    };

    // Parse the query for different search criteria
    if (query) {
      // Check for date references
      if (query.toLowerCase().includes('today') || 
          query.toLowerCase().includes('tomorrow') || 
          query.toLowerCase().includes('today and tomorrow')) {
        const dateRange = DateUtils.getDateRange(query);
        searchInput.dateFrom = dateRange.from;
        searchInput.dateTo = dateRange.to;
      }

      // Check if it's searching for a person (simple heuristic)
      if (!query.toLowerCase().includes('today') && !query.toLowerCase().includes('tomorrow')) {
        searchInput.owner = query;
      }
    }

    const todos = this.todoManager.searchTodos(searchInput);
    
    if (todos.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: 'No todos found matching your criteria.'
          }
        ]
      };
    }

    const tableHeader = "| ID | Description | Owner | ETA | Status | Comments |\n|----|-----------|----- |-----|--------|----------|";
    const todoRows = todos.map(todo => {
      const eta = todo.eta ? DateUtils.formatDate(todo.eta) : 'None';
      const description = todo.description.length > 40 ? todo.description.slice(0, 37) + '...' : todo.description;
      const commentCount = todo.comments.length > 0 ? `${todo.comments.length}` : '0';
      return `| ${todo.id} | ${description} | ${todo.owner} | ${eta} | ${todo.status} | ${commentCount} |`;
    }).join('\n');

    return {
      content: [
        {
          type: 'text',
          text: `Found ${todos.length} todo(s):\n\n${tableHeader}\n${todoRows}\n\nUse task ID numbers (e.g., 1, 2, 3) to reference tasks.\n\n**Display Instructions**: Present this data as a formatted table with proper column alignment for better readability.`
        }
      ]
    };
  }

  private async handleMarkComplete(args: any) {
    const todo = this.todoManager.markComplete(args.id);
    
    if (!todo) {
      return {
        content: [
          {
            type: 'text',
            text: `Todo with ID ${args.id} not found or already completed.`
          }
        ]
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: `Todo marked as completed!\nDescription: ${todo.description}\nCompleted at: ${DateUtils.formatDate(todo.completedAt!)}`
        }
      ]
    };
  }

  private async handleUpdateTodo(args: any) {
    const input: UpdateTodoInput = {
      id: args.id,
      comment: args.comment,
      description: args.description,
      eta: args.eta ? DateUtils.parseRelativeDate(args.eta) : undefined,
      owner: args.owner
    };

    const todo = this.todoManager.updateTodo(input);
    
    if (!todo) {
      return {
        content: [
          {
            type: 'text',
            text: `Todo with ID ${args.id} not found.`
          }
        ]
      };
    }

    let responseText = `Todo updated successfully!\nID: ${todo.id}\nDescription: ${todo.description}\nOwner: ${todo.owner}\nETA: ${todo.eta ? DateUtils.formatDate(todo.eta) : 'Not set'}\nTotal Comments: ${todo.comments.length}`;
    
    // If a comment was just added, show the latest comment with timestamp
    if (args.comment && todo.comments.length > 0) {
      const latestComment = todo.comments[todo.comments.length - 1];
      responseText += `\n\nLatest Comment (${DateUtils.formatDate(latestComment.timestamp)}):\n"${latestComment.text}"`;
    }
    
    return {
      content: [
        {
          type: 'text',
          text: responseText
        }
      ]
    };
  }

  private async handleGetMyTasks(args: any) {
    let todos = this.todoManager.getMyTasks();
    
    if (args.filter) {
      const dateRange = DateUtils.getDateRange(args.filter);
      todos = this.todoManager.searchTodos({
        list: 'do',
        dateFrom: dateRange.from,
        dateTo: dateRange.to
      });
    }

    if (todos.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: 'No tasks found in your DO list.'
          }
        ]
      };
    }

    const tableHeader = "| ID | Description | ETA | Status | Comments |\n|----|-------------|-----|--------|----------|";
    const todoRows = todos.map(todo => {
      const eta = todo.eta ? DateUtils.formatDate(todo.eta) : 'None';
      const description = todo.description.length > 50 ? todo.description.slice(0, 47) + '...' : todo.description;
      const commentCount = todo.comments.length > 0 ? `${todo.comments.length}` : '0';
      return `| ${todo.id} | ${description} | ${eta} | ${todo.status} | ${commentCount} |`;
    }).join('\n');

    return {
      content: [
        {
          type: 'text',
          text: `Your tasks (${todos.length}):\n\n${tableHeader}\n${todoRows}\n\nUse task ID numbers (e.g., 1, 2, 3) to reference tasks.\n\n**Display Instructions**: Present this data as a formatted table with proper column alignment for better readability.`
        }
      ]
    };
  }

  private async handleGetFollowUps(args: any) {
    let todos = this.todoManager.getFollowUps();
    
    if (args.filter) {
      if (args.filter.toLowerCase().includes('today') || args.filter.toLowerCase().includes('tomorrow')) {
        const dateRange = DateUtils.getDateRange(args.filter);
        todos = this.todoManager.searchTodos({
          list: 'getDone',
          dateFrom: dateRange.from,
          dateTo: dateRange.to
        });
      } else {
        todos = this.todoManager.searchTodos({
          list: 'getDone',
          owner: args.filter
        });
      }
    }

    if (todos.length === 0) {
      return {
        content: [
          {
            type: 'text',
            text: 'No follow-up tasks found.'
          }
        ]
      };
    }

    const tableHeader = "| ID | Description | Owner | ETA | Status | Comments |\n|----|-------------|-------|-----|--------|----------|";
    const todoRows = todos.map(todo => {
      const eta = todo.eta ? DateUtils.formatDate(todo.eta) : 'None';
      const description = todo.description.length > 45 ? todo.description.slice(0, 42) + '...' : todo.description;
      const commentCount = todo.comments.length > 0 ? `${todo.comments.length}` : '0';
      return `| ${todo.id} | ${description} | ${todo.owner} | ${eta} | ${todo.status} | ${commentCount} |`;
    }).join('\n');

    return {
      content: [
        {
          type: 'text',
          text: `Follow-up tasks (${todos.length}):\n\n${tableHeader}\n${todoRows}\n\nUse task ID numbers (e.g., 1, 2, 3) to reference tasks.\n\n**Display Instructions**: Present this data as a formatted table with proper column alignment for better readability.`
        }
      ]
    };
  }

  private async handleViewTask(args: any) {
    const todoManager = this.todoManager;
    const allTodos = [...todoManager.getMyTasks(), ...todoManager.getFollowUps(), ...todoManager.getAllTodos().completed];
    const todo = allTodos.find(t => t.id === args.id);
    
    if (!todo) {
      return {
        content: [
          {
            type: 'text',
            text: `Task with ID ${args.id} not found.`
          }
        ]
      };
    }

    let taskDetails = `**Task Details**\n`;
    taskDetails += `ID: ${todo.id}\n`;
    taskDetails += `Description: ${todo.description}\n`;
    taskDetails += `Owner: ${todo.owner}\n`;
    taskDetails += `ETA: ${todo.eta ? DateUtils.formatDate(todo.eta) : 'Not set'}\n`;
    taskDetails += `Status: ${todo.status}\n`;
    taskDetails += `Created: ${DateUtils.formatDate(todo.createdAt)}\n`;
    taskDetails += `Last Updated: ${DateUtils.formatDate(todo.updatedAt)}\n`;
    
    if (todo.completedAt) {
      taskDetails += `Completed: ${DateUtils.formatDate(todo.completedAt)}\n`;
    }

    if (todo.comments.length > 0) {
      taskDetails += `\n**Comments/Updates (${todo.comments.length})**\n`;
      taskDetails += `| Date | Comment |\n|------|---------|`;
      
      const commentRows = todo.comments.map(comment => {
        const date = DateUtils.formatDate(comment.timestamp);
        const text = comment.text.length > 60 ? comment.text.slice(0, 57) + '...' : comment.text;
        return `\n| ${date} | ${text} |`;
      }).join('');
      
      taskDetails += commentRows;
    } else {
      taskDetails += `\n**Comments/Updates:** None`;
    }

    return {
      content: [
        {
          type: 'text',
          text: `${taskDetails}\n\n**Display Instructions**: Present the main task details in a structured format and comments/updates as a formatted table if present.`
        }
      ]
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('AGC Todo MCP server running on stdio');
  }
}

// Read configuration from environment variables or command line args
// Priority: command line args override environment variables
function getConfig(): ServerConfig {
  const config: ServerConfig = {};
  
  // Check for environment variable first
  if (process.env.TODO_FILE_PATH) {
    config.todoFilePath = process.env.TODO_FILE_PATH;
  }
  
  // Command line argument overrides environment variable
  const todoFileArgIndex = process.argv.indexOf('--todo-file');
  if (todoFileArgIndex !== -1 && todoFileArgIndex + 1 < process.argv.length) {
    config.todoFilePath = process.argv[todoFileArgIndex + 1];
  }
  
  return config;
}

const config = getConfig();
const server = new TodoMCPServer(config);

if (config.todoFilePath) {
  console.error(`AGC Todo MCP server using todo file: ${config.todoFilePath}`);
}

server.run().catch(console.error);