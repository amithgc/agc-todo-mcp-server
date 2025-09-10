# Setting up AGC Todo MCP Server with Claude Desktop on Mac

## Step 1: Build the Server
Make sure your server is built and ready in your project directory:
`/path/to/your/agc-todo-mcp-server`

## Step 2: Open Terminal and Navigate to Claude's Config Directory

```bash
# Navigate to Claude's config directory
cd ~/Library/Application\ Support/Claude/

# Check if config file exists
ls -la claude_desktop_config.json
```

## Step 3: Create or Edit the Configuration File

### Option A: If the file doesn't exist, create it:
```bash
touch claude_desktop_config.json
open -a TextEdit claude_desktop_config.json
```

### Option B: If the file exists, edit it:
```bash
open -a TextEdit claude_desktop_config.json
```

## Step 4: Add Your MCP Server Configuration

Copy and paste this configuration into the file:

### Basic Configuration (todos.json in server directory):
```json
{
  "mcpServers": {
    "agc-todo": {
      "command": "node",
      "args": ["/path/to/your/agc-todo-mcp-server/build/index.js"]
    }
  }
}
```

### Custom Location Configuration (Choose ONE method):

**Method A: Using Command Line Argument (Recommended)**
```json
{
  "mcpServers": {
    "agc-todo": {
      "command": "node",
      "args": [
        "/path/to/your/agc-todo-mcp-server/build/index.js",
        "--todo-file",
        "/path/to/your/custom/todos.json"
      ]
    }
  }
}
```

**Method B: Using Environment Variable**
```json
{
  "mcpServers": {
    "agc-todo": {
      "command": "node",
      "args": ["/path/to/your/agc-todo-mcp-server/build/index.js"],
      "env": {
        "TODO_FILE_PATH": "/path/to/your/custom/todos.json"
      }
    }
  }
}
```

### If you already have other MCP servers configured:
```json
{
  "mcpServers": {
    "existing-server": {
      "command": "some-command",
      "args": ["arg1", "arg2"]
    },
    "agc-todo": {
      "command": "node",
      "args": ["/Users/amithgc/Code/GitHub/agc-todo-mcp-server/build/index.js"]
    }
  }
}
```

## Step 5: Save the File and Restart Claude Desktop

1. **Save** the configuration file (Cmd+S)
2. **Quit** Claude Desktop completely (Cmd+Q)
3. **Restart** Claude Desktop from Applications

## Step 6: Verify the Setup

After Claude Desktop restarts, open a new conversation and try these commands:

### Test 1: Add a todo
```
Add a todo for me "Test the new todo system by tomorrow"
```

### Test 2: Check your tasks
```
What are my tasks?
```

### Test 3: Add a follow-up task
```
Follow up with John to complete the API review by Friday
```

## Step 7: Check Server Logs (If Issues)

If something doesn't work, you can check the Claude Desktop logs:

```bash
# View Claude Desktop logs
tail -f ~/Library/Logs/Claude/mcp*.log
```

## Troubleshooting

### Issue: "Command not found" or server not starting

**Solution 1: Verify Node.js path**
```bash
which node
# Use the output path in your configuration instead of just "node"
```

**Solution 2: Use absolute path to node**
```json
{
  "mcpServers": {
    "agc-todo": {
      "command": "/usr/local/bin/node",
      "args": ["/path/to/your/agc-todo-mcp-server/build/index.js"]
    }
  }
}
```

### Issue: Permission denied

**Solution: Make the build file executable**
```bash
chmod +x /path/to/your/agc-todo-mcp-server/build/index.js
```

### Issue: JSON file location

**Default location:** If you don't specify a path, `todos.json` will be created in your server directory.

**Custom location:** Use the `--todo-file` argument or `TODO_FILE_PATH` environment variable as shown above.

## Quick Command Reference

Once set up, you can use these natural language commands in Claude Desktop:

- `Add a todo for me "Complete project by Friday"`
- `What are my tasks?`
- `What are my tasks for today and tomorrow?`
- `Follow up with Sarah about the design review`
- `Who should I follow up with?`
- `Search for tasks for John`
- `Add an update to task [ID]: Making good progress`
- `Mark task [ID] as complete`

## File Locations Summary

- **Server code:** `/path/to/your/agc-todo-mcp-server/`
- **Config file:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Default todos:** `./todos.json` (in server directory)
- **Custom todos:** Wherever you specify with `--todo-file`
- **Logs:** `~/Library/Logs/Claude/mcp*.log`