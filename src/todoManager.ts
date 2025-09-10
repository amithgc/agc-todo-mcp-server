import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { Todo, TodoData, TodoList, AddTodoInput, UpdateTodoInput, SearchTodoInput, TodoComment } from './types.js';

export class TodoManager {
  private data: TodoData;
  private filePath: string;

  constructor(filePath: string = './todos.json') {
    this.filePath = resolve(filePath);
    this.data = this.loadData();
  }

  private loadData(): TodoData {
    if (!existsSync(this.filePath)) {
      const emptyData: TodoData = {
        do: [],
        getDone: [],
        completed: [],
        nextId: 1
      };
      this.saveData(emptyData);
      return emptyData;
    }
    
    try {
      const fileContent = readFileSync(this.filePath, 'utf-8');
      const data = JSON.parse(fileContent) as TodoData;
      
      // Handle migration from old format without nextId
      if (!data.nextId) {
        data.nextId = this.calculateNextId(data);
      }
      
      return data;
    } catch (error) {
      console.error('Error reading todos file:', error);
      return { do: [], getDone: [], completed: [], nextId: 1 };
    }
  }

  private calculateNextId(data: TodoData): number {
    let maxId = 0;
    const allTodos = [...data.do, ...data.getDone, ...data.completed];
    
    for (const todo of allTodos) {
      const id = typeof todo.id === 'string' ? parseInt(todo.id, 10) : todo.id;
      if (!isNaN(id) && id > maxId) {
        maxId = id;
      }
    }
    
    return maxId + 1;
  }

  private saveData(data?: TodoData): void {
    const dataToSave = data || this.data;
    try {
      writeFileSync(this.filePath, JSON.stringify(dataToSave, null, 2));
    } catch (error) {
      console.error('Error saving todos file:', error);
    }
  }

  private getCurrentTime(): string {
    return new Date().toISOString();
  }

  addTodo(input: AddTodoInput): Todo {
    const newTodo: Todo = {
      id: this.data.nextId,
      description: input.description,
      owner: input.owner || 'current-user',
      eta: input.eta || '',
      comments: [],
      createdAt: this.getCurrentTime(),
      updatedAt: this.getCurrentTime(),
      status: 'pending'
    };

    this.data.nextId++;
    this.data[input.list].push(newTodo);
    this.saveData();
    return newTodo;
  }

  updateTodo(input: UpdateTodoInput): Todo | null {
    const todo = this.findTodoById(input.id);
    if (!todo.todo) {
      return null;
    }

    const todoToUpdate = todo.todo;
    const updatedTime = this.getCurrentTime();

    if (input.description !== undefined) todoToUpdate.description = input.description;
    if (input.owner !== undefined) todoToUpdate.owner = input.owner;
    if (input.eta !== undefined) todoToUpdate.eta = input.eta;
    if (input.status !== undefined) todoToUpdate.status = input.status;
    
    todoToUpdate.updatedAt = updatedTime;

    if (input.comment) {
      const newComment: TodoComment = {
        timestamp: updatedTime,
        text: input.comment
      };
      todoToUpdate.comments.push(newComment);
    }

    this.saveData();
    return todoToUpdate;
  }

  markComplete(id: number): Todo | null {
    const todo = this.findTodoById(id);
    if (!todo.todo || todo.list === 'completed') {
      return null;
    }

    const todoToComplete = todo.todo;
    const completedTime = this.getCurrentTime();

    // Remove from current list
    this.data[todo.list] = this.data[todo.list].filter(t => t.id !== id);

    // Add to completed list
    todoToComplete.status = 'completed';
    todoToComplete.completedAt = completedTime;
    todoToComplete.updatedAt = completedTime;
    todoToComplete.originalList = todo.list;

    this.data.completed.push(todoToComplete);
    this.saveData();
    return todoToComplete;
  }

  private findTodoById(id: number): { todo: Todo | null; list: TodoList } {
    for (const listName of ['do', 'getDone', 'completed'] as TodoList[]) {
      const todo = this.data[listName].find(t => t.id === id);
      if (todo) {
        return { todo, list: listName };
      }
    }
    return { todo: null, list: 'do' };
  }

  searchTodos(input: SearchTodoInput): Todo[] {
    let todos: Todo[] = [];

    if (input.list) {
      todos = [...this.data[input.list]];
    } else {
      todos = [...this.data.do, ...this.data.getDone, ...this.data.completed];
    }

    // Filter by owner
    if (input.owner) {
      todos = todos.filter(todo => 
        todo.owner.toLowerCase().includes(input.owner!.toLowerCase())
      );
    }

    // Filter by description
    if (input.description) {
      todos = todos.filter(todo => 
        todo.description.toLowerCase().includes(input.description!.toLowerCase())
      );
    }

    // Filter by status
    if (input.status) {
      todos = todos.filter(todo => todo.status === input.status);
    }

    // Filter by date range
    if (input.dateFrom || input.dateTo) {
      todos = todos.filter(todo => {
        if (!todo.eta) return false;
        
        const todoDate = new Date(todo.eta);
        const fromDate = input.dateFrom ? new Date(input.dateFrom) : null;
        const toDate = input.dateTo ? new Date(input.dateTo) : null;

        if (fromDate && todoDate < fromDate) return false;
        if (toDate && todoDate > toDate) return false;
        
        return true;
      });
    }

    return todos;
  }

  getMyTasks(): Todo[] {
    return this.data.do;
  }

  getFollowUps(): Todo[] {
    return this.data.getDone;
  }

  getTasksByDateRange(dateFrom?: string, dateTo?: string): Todo[] {
    return this.searchTodos({ dateFrom, dateTo });
  }

  getAllTodos(): TodoData {
    return { ...this.data };
  }
}