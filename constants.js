// Deprecated legacy JS constants. See src/constants.ts.

// Constants & Action Types
export const STORAGE_KEY = 'beast_todos_v1';
export const THEME_KEY = 'beast_todos_theme';
export const GROUP_KEY = 'beast_todos_group_completed_last';
export const HISTORY_LIMIT = 200;
export const LAYOUT = Object.freeze({
  paginationReserve: 40,
  viewportPadding: 24,
  widthRecalcDelta: 80
});
export const ACTION = Object.freeze({
  ADD: 'add',
  UPDATE: 'update',
  DELETE: 'delete',
  REORDER: 'reorder',
  CLEAR_COMPLETED: 'clearCompleted',
  IMPORT: 'import',
  SORT_DUE: 'sortDue',
  INITIAL_REORDER: 'initialReorder'
});
