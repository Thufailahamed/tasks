import { computeTaskProgress } from '../../lib/task-utils';

export function TaskProgressBar({
  task,
  size = 'md',
  showLabel = true,
}: {
  task: { status: string; subtasks?: { id: number; completed: boolean; title?: string }[] };
  size?: 'sm' | 'md';
  showLabel?: boolean;
}) {
  const progress = computeTaskProgress(task);

  return (
    <div className={`ent-progress ent-progress--${size}`}>
      <div className="ent-progress-track" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="ent-progress-fill" style={{ width: `${progress.percent}%` }} />
      </div>
      {showLabel && (
        <span className="ent-progress-label">
          {progress.source === 'subtasks'
            ? `${progress.completed}/${progress.total} (${progress.percent}%)`
            : `${progress.percent}%`}
        </span>
      )}
    </div>
  );
}
