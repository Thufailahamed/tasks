import type { TaskPriority } from '../../lib/task-utils';

export function PriorityPill({ priority }: { priority: TaskPriority }) {
  const key = priority.toLowerCase() as 'low' | 'medium' | 'high';
  return <span className={`ent-pill ent-pill--${key}`}>{priority}</span>;
}
