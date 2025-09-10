# Todo Data Structure

## JSON File Structure (todos.json)
```json
{
  "do": [
    {
      "id": 1,
      "description": "Task description",
      "owner": "user-name", // For DO list, this is the current user
      "eta": "2024-09-12T00:00:00Z", // ISO date string
      "comments": [
        {
          "timestamp": "2024-09-10T10:30:00Z",
          "text": "Update comment"
        }
      ],
      "createdAt": "2024-09-10T09:00:00Z",
      "updatedAt": "2024-09-10T10:30:00Z",
      "status": "pending" // pending, in-progress, etc.
    }
  ],
  "getDone": [
    {
      "id": 2,
      "description": "Task to follow up with others",
      "owner": "other-person-name", // Person responsible for the task
      "eta": "2024-09-12T00:00:00Z",
      "comments": [
        {
          "timestamp": "2024-09-10T10:30:00Z",
          "text": "Follow up comment"
        }
      ],
      "createdAt": "2024-09-10T09:00:00Z",
      "updatedAt": "2024-09-10T10:30:00Z",
      "status": "waiting-for-others"
    }
  ],
  "completed": [
    {
      "id": 3,
      "description": "Completed task",
      "owner": "owner-name",
      "eta": "2024-09-12T00:00:00Z",
      "comments": [],
      "createdAt": "2024-09-10T09:00:00Z",
      "updatedAt": "2024-09-10T15:00:00Z",
      "completedAt": "2024-09-10T15:00:00Z",
      "status": "completed",
      "originalList": "do" // Track which list it came from
    }
  ],
  "nextId": 4 // Auto-incrementing ID tracker
}
```

## MCP Methods to Implement
1. `add_todo` - Add new todo to DO or GET_DONE list
2. `search_todos` - Search todos by various criteria
3. `mark_complete` - Move todo to completed list
4. `update_todo` - Update todo details or add comments
5. `get_my_tasks` - Get current user's tasks from DO list
6. `get_follow_ups` - Get tasks from GET_DONE list
7. `get_tasks_by_date` - Filter tasks by date range
8. `get_tasks_by_owner` - Filter tasks by owner