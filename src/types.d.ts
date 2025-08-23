export interface Todo {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
  due: string | null;
}

export interface HistoryEntryAdd { type: 'add'; id: string; }
export interface HistoryEntryDelete { type: 'delete'; todo: Todo; index: number; }
export interface HistoryEntryUpdate { type: 'update'; before: Todo; after: Todo; }
export interface HistoryEntryReorder { type: 'reorder'; prevOrder: string[]; nextOrder: string[]; }
export interface HistoryEntryClearCompleted { type: 'clearCompleted'; prev: Todo[]; }
export interface HistoryEntryImport { type: 'import'; prev: Todo[]; }
export interface HistoryEntrySortDue { type: 'sortDue'; prev: Todo[]; }
export interface HistoryEntryInitialReorder { type: 'initialReorder'; prev: Todo[]; }
export type HistoryEntry = HistoryEntryAdd | HistoryEntryDelete | HistoryEntryUpdate | HistoryEntryReorder | HistoryEntryClearCompleted | HistoryEntryImport | HistoryEntrySortDue | HistoryEntryInitialReorder;
