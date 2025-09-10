export interface TodoComment {
  timestamp: string;
  text: string;
}

export interface Todo {
  id: number;
  description: string;
  owner: string;
  eta: string; // ISO date string
  comments: TodoComment[];
  createdAt: string;
  updatedAt: string;
  status: string;
  completedAt?: string;
  originalList?: 'do' | 'getDone';
}

export interface TodoData {
  do: Todo[];
  getDone: Todo[];
  completed: Todo[];
  nextId: number; // Track the next available ID
}

export type TodoList = 'do' | 'getDone' | 'completed';

export interface AddTodoInput {
  description: string;
  owner?: string;
  eta?: string;
  list: 'do' | 'getDone';
}

export interface UpdateTodoInput {
  id: number;
  description?: string;
  owner?: string;
  eta?: string;
  status?: string;
  comment?: string;
}

export interface SearchTodoInput {
  owner?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  list?: TodoList;
  description?: string;
}