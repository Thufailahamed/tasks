export type TaskStatus = 'ToDo' | 'InProgress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  ToDo: 'To Do',
  InProgress: 'In Progress',
  Completed: 'Completed',
};

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function taskKey(id: number): string {
  return `TSK-${String(id).padStart(4, '0')}`;
}

export function isOverdue(dueDate?: string | null, status?: string): boolean {
  if (!dueDate || status === 'Completed') return false;
  return new Date(dueDate) < new Date();
}

export type SubtaskLite = { id: number; completed: boolean; title?: string };

export interface TaskProgress {
  percent: number;
  completed: number;
  total: number;
  source: 'subtasks' | 'status';
}

export function computeTaskProgress(task: {
  status: string;
  subtasks?: SubtaskLite[];
}): TaskProgress {
  const subs = task.subtasks ?? [];
  if (subs.length > 0) {
    const completed = subs.filter((s) => s.completed).length;
    return {
      percent: Math.round((completed / subs.length) * 100),
      completed,
      total: subs.length,
      source: 'subtasks',
    };
  }
  const statusPercent: Record<string, number> = {
    ToDo: 0,
    InProgress: 50,
    Completed: 100,
  };
  return {
    percent: statusPercent[task.status] ?? 0,
    completed: 0,
    total: 0,
    source: 'status',
  };
}

export { API_BASE, API_URL } from './config';
