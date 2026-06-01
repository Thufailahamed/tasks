import { STATUS_LABELS, type TaskStatus } from '../../lib/task-utils';

const CLASS: Record<TaskStatus, string> = {
  ToDo: 'ent-pill--todo',
  InProgress: 'ent-pill--inprogress',
  Completed: 'ent-pill--completed',
};

export function StatusPill({ status }: { status: TaskStatus }) {
  return (
    <span className={`ent-pill ${CLASS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
