'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '../../../../context/auth.context';
import { useWebSocket } from '../../../../context/websocket.context';
import {
  Trash2,
  Upload,
  FileText,
  AlertTriangle,
  Plus,
  X,
  CircleDot,
  Users,
  Calendar,
  Clock,
  UserCircle,
} from 'lucide-react';
import { StatusPill } from '../../../../components/enterprise/StatusPill';
import { PriorityPill } from '../../../../components/enterprise/PriorityPill';
import { TaskProgressBar } from '../../../../components/enterprise/TaskProgressBar';
import { EntSelect } from '../../../../components/enterprise/EntSelect';
import {
  formatDate,
  formatDateTime,
  taskKey,
  STATUS_LABELS,
  computeTaskProgress,
  API_BASE,
  type TaskStatus,
  type TaskPriority,
} from '../../../../lib/task-utils';

type Subtask = {
  id: number;
  title: string;
  completed: boolean;
};

function personInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const taskId = Number(params.id);
  const { user, apiFetch } = useAuth();
  const { taskUpdateTrigger } = useWebSocket();

  const [task, setTask] = useState<any | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);

  const isPMOrAdmin = user?.role === 'Admin' || user?.role === 'ProjectManager';
  const canEditContent =
    isPMOrAdmin || (user && task?.assigneeId === user.id);

  const loadTask = useCallback(async () => {
    if (!taskId || Number.isNaN(taskId)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/tasks/${taskId}`);
      setTask(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load task');
      setTask(null);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, taskId]);

  useEffect(() => {
    loadTask();
  }, [loadTask, taskUpdateTrigger]);

  useEffect(() => {
    if (!isPMOrAdmin) return;
    apiFetch('/users?isActive=true')
      .then(setUsersList)
      .catch(() => {});
  }, [isPMOrAdmin, apiFetch]);

  const progress = useMemo(
    () => (task ? computeTaskProgress(task) : null),
    [task]
  );

  const activityItems = useMemo(() => {
    if (!task) return [];
    const items: { id: string; text: string; time: string; sort: number }[] = [];

    items.push({
      id: 'created',
      text: `Task created by ${task.creator?.name ?? 'Unknown'}`,
      time: task.createdAt,
      sort: new Date(task.createdAt).getTime(),
    });

    (task.subtasks ?? []).forEach((st: Subtask) => {
      items.push({
        id: `sub-${st.id}`,
        text: st.completed ? `Subtask completed: ${st.title}` : `Subtask added: ${st.title}`,
        time: task.updatedAt,
        sort: new Date(task.updatedAt).getTime() + st.id,
      });
    });

    (task.comments ?? []).forEach((c: any) => {
      items.push({
        id: `comment-${c.id}`,
        text: `${c.user?.name ?? 'Someone'} commented`,
        time: c.createdAt,
        sort: new Date(c.createdAt).getTime(),
      });
    });

    return items.sort((a, b) => b.sort - a.sort).slice(0, 12);
  }, [task]);

  const updateTask = async (updates: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      await loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task permanently?')) return;
    try {
      await apiFetch(`/tasks/${taskId}`, { method: 'DELETE' });
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await apiFetch(`/tasks/${taskId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText }),
      });
      setCommentText('');
      loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add comment');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await apiFetch(`/tasks/${taskId}/attachments`, {
        method: 'POST',
        body: formData,
      });
      loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to upload file');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const addSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    try {
      await apiFetch(`/tasks/${taskId}/subtasks`, {
        method: 'POST',
        body: JSON.stringify({ title: newSubtaskTitle.trim() }),
      });
      setNewSubtaskTitle('');
      await loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add subtask');
    }
  };

  const toggleSubtask = async (subtask: Subtask) => {
    try {
      await apiFetch(`/tasks/${taskId}/subtasks/${subtask.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !subtask.completed }),
      });
      await loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update subtask');
    }
  };

  const removeSubtask = async (subtaskId: number) => {
    try {
      await apiFetch(`/tasks/${taskId}/subtasks/${subtaskId}`, {
        method: 'DELETE',
      });
      await loadTask();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete subtask');
    }
  };

  if (loading) {
    return <div className="ent-empty">Loading task…</div>;
  }

  if (!task) {
    return (
      <>
        <nav className="ent-breadcrumb">
          <Link href="/dashboard">Tasks</Link>
          <span className="ent-breadcrumb-sep">/</span>
          <span className="ent-breadcrumb-current">Not found</span>
        </nav>
        <div className="ent-form-panel" style={{ padding: 24 }}>
          <p>{error || 'Task not found or access denied.'}</p>
          <Link href="/dashboard" className="ent-btn ent-btn--secondary" style={{ marginTop: 16 }}>
            Back to tasks
          </Link>
        </div>
      </>
    );
  }

  const subtasks: Subtask[] = task.subtasks ?? [];

  return (
    <>
      <nav className="ent-breadcrumb" aria-label="Breadcrumb">
        <Link href="/dashboard">Tasks</Link>
        <span className="ent-breadcrumb-sep">/</span>
        <span className="ent-breadcrumb-current">{taskKey(task.id)}</span>
      </nav>

      {error && (
        <div className="ent-alert ent-alert--error" role="alert" style={{ marginBottom: 16 }}>
          <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginRight: 8 }} />
          {error}
        </div>
      )}

      <div className="ent-task-layout">
        <div className="ent-task-main">
          <div className="ent-form-panel">
            <div className="ent-form-panel-header ent-task-progress-hero">
              <span className="ent-table-key">{taskKey(task.id)}</span>
              <h1 className="ent-task-title" style={{ marginTop: 8 }}>
                {task.title}
              </h1>
              <div className="ent-task-meta-row" style={{ marginBottom: 16 }}>
                <StatusPill status={task.status as TaskStatus} />
                <PriorityPill priority={task.priority as TaskPriority} />
              </div>
              <div className="ent-task-progress-hero-top">
                <strong>Overall progress</strong>
                <span className="ent-field-hint" style={{ margin: 0 }}>
                  {progress?.source === 'subtasks'
                    ? 'Based on checklist items'
                    : 'Based on workflow status'}
                </span>
              </div>
              <TaskProgressBar task={task} size="md" />
            </div>
          </div>

          <div className="ent-form-panel" style={{ marginTop: 20 }}>
            <div className="ent-form-panel-body">
              <h2 className="ent-form-section-title">
                Checklist ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
              </h2>
              {subtasks.length === 0 ? (
                <p className="ent-field-hint">No subtasks yet. Break this work into smaller steps.</p>
              ) : (
                <ul className="ent-subtask-list">
                  {subtasks.map((st) => (
                    <li
                      key={st.id}
                      className={`ent-subtask-item${st.completed ? ' is-done' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="ent-subtask-check"
                        checked={st.completed}
                        disabled={!canEditContent}
                        onChange={() => toggleSubtask(st)}
                        aria-label={`Mark "${st.title}" complete`}
                      />
                      <span className="ent-subtask-title">{st.title}</span>
                      {canEditContent && (
                        <button
                          type="button"
                          className="ent-subtask-delete"
                          onClick={() => removeSubtask(st.id)}
                          aria-label={`Remove subtask ${st.title}`}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canEditContent && (
                <form className="ent-subtask-add" onSubmit={addSubtask}>
                  <input
                    className="ent-input"
                    style={{ flex: 1 }}
                    placeholder="Add a subtask…"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  />
                  <button type="submit" className="ent-btn ent-btn--secondary">
                    <Plus size={14} aria-hidden />
                    Add
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="ent-form-panel" style={{ marginTop: 20 }}>
            <div className="ent-form-panel-body">
              <h2 className="ent-form-section-title">Description</h2>
              {task.description ? (
                <p className="ent-description" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                  {task.description}
                </p>
              ) : (
                <p className="ent-field-hint" style={{ margin: 0 }}>
                  No description provided.
                </p>
              )}
            </div>
          </div>

          <div className="ent-form-panel" style={{ marginTop: 20 }}>
            <div className="ent-form-panel-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 className="ent-form-section-title" style={{ margin: 0, border: 'none', padding: 0 }}>
                  Attachments ({task.attachments?.length ?? 0})
                </h2>
                <label className="ent-btn ent-btn--secondary" style={{ cursor: 'pointer' }}>
                  <Upload size={14} aria-hidden />
                  {uploadingFile ? 'Uploading…' : 'Upload'}
                  <input
                    type="file"
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                    disabled={uploadingFile}
                  />
                </label>
              </div>
              {!task.attachments?.length ? (
                <p className="ent-field-hint" style={{ margin: 0 }}>No attachments.</p>
              ) : (
                task.attachments.map((file: any) => (
                  <div key={file.id} className="ent-attachment-row">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileText size={16} aria-hidden />
                      {file.filename}
                    </span>
                    <a href={`${API_BASE}${file.filepath}`} download target="_blank" rel="noreferrer">
                      Download
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="ent-form-panel" style={{ marginTop: 20 }}>
            <div className="ent-form-panel-body">
              <h2 className="ent-form-section-title">
                Comments ({task.comments?.length ?? 0})
              </h2>
              {task.comments?.length ? (
                task.comments.map((comment: any) => (
                  <div key={comment.id} className="ent-comment">
                    <div className="ent-comment-meta">
                      <strong>{comment.user?.name}</strong>
                      <time>{formatDateTime(comment.createdAt)}</time>
                    </div>
                    <p className="ent-comment-text">{comment.content}</p>
                  </div>
                ))
              ) : (
                <p className="ent-field-hint">No comments yet.</p>
              )}
              <form onSubmit={handleComment} style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                <input
                  className="ent-input"
                  style={{ flex: 1 }}
                  placeholder="Add a comment…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button type="submit" className="ent-btn ent-btn--primary">
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>

        <aside className="ent-task-sidebar">
          <div className="ent-details-panel">
            <header className="ent-details-panel-header">
              <h2>Task properties</h2>
              {saving && <span className="ent-details-saving">Saving…</span>}
            </header>

            <div className="ent-details-panel-body">
              <section className="ent-details-group" aria-labelledby="workflow-heading">
                <h3 id="workflow-heading" className="ent-details-group-title">
                  <CircleDot aria-hidden />
                  Workflow
                </h3>

                <div className="ent-details-field">
                  <label htmlFor="task-status">Status</label>
                  <div className="ent-details-field-preview">
                    <StatusPill status={task.status as TaskStatus} />
                  </div>
                  <EntSelect
                    fullWidth
                    aria-label="Task status"
                    value={task.status}
                    disabled={saving}
                    onChange={(status) => updateTask({ status })}
                    options={(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => ({
                      value: s,
                      label: STATUS_LABELS[s],
                    }))}
                  />
                </div>

                <div className="ent-details-field">
                  <label htmlFor="task-priority">Priority</label>
                  <div className="ent-details-field-preview">
                    <PriorityPill priority={task.priority as TaskPriority} />
                  </div>
                  {isPMOrAdmin ? (
                    <EntSelect
                      fullWidth
                      aria-label="Task priority"
                      value={task.priority}
                      disabled={saving}
                      onChange={(priority) => updateTask({ priority })}
                      options={[
                        { value: 'Low', label: 'Low' },
                        { value: 'Medium', label: 'Medium' },
                        { value: 'High', label: 'High' },
                      ]}
                    />
                  ) : (
                    <div className="ent-details-value">
                      <PriorityPill priority={task.priority as TaskPriority} />
                    </div>
                  )}
                </div>
              </section>

              <section className="ent-details-group" aria-labelledby="people-heading">
                <h3 id="people-heading" className="ent-details-group-title">
                  <Users aria-hidden />
                  People
                </h3>

                <div className="ent-details-field">
                  <label>Assignee</label>
                  {isPMOrAdmin ? (
                    <>
                      <EntSelect
                        fullWidth
                        aria-label="Task assignee"
                        value={task.assigneeId != null ? String(task.assigneeId) : ''}
                        disabled={saving}
                        onChange={(id) =>
                          updateTask({
                            assigneeId: id ? Number(id) : null,
                          })
                        }
                        options={[
                          { value: '', label: 'Unassigned' },
                          ...usersList.map((u) => ({
                            value: String(u.id),
                            label: u.name,
                          })),
                        ]}
                      />
                      {task.assignee && (
                        <div className="ent-details-person">
                          <span className="ent-details-person-avatar" aria-hidden>
                            {personInitials(task.assignee.name)}
                          </span>
                          <div className="ent-details-person-info">
                            <strong>{task.assignee.name}</strong>
                            <span>{task.assignee.email}</span>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="ent-details-person">
                      <span className="ent-details-person-avatar" aria-hidden>
                        {task.assignee ? personInitials(task.assignee.name) : '—'}
                      </span>
                      <div className="ent-details-person-info">
                        <strong>{task.assignee?.name ?? 'Unassigned'}</strong>
                        <span>{task.assignee?.email ?? 'No one assigned'}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="ent-details-field">
                  <label>Reporter</label>
                  <div className="ent-details-person">
                    <span className="ent-details-person-avatar" aria-hidden>
                      {task.creator ? personInitials(task.creator.name) : '—'}
                    </span>
                    <div className="ent-details-person-info">
                      <strong>{task.creator?.name ?? '—'}</strong>
                      <span>Created this task</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="ent-details-group" aria-labelledby="schedule-heading">
                <h3 id="schedule-heading" className="ent-details-group-title">
                  <Calendar aria-hidden />
                  Schedule
                </h3>

                <div className="ent-details-field">
                  <label htmlFor="task-due-date">Due date</label>
                  {isPMOrAdmin ? (
                    <div className="ent-date-field">
                      <input
                        id="task-due-date"
                        type="date"
                        className="ent-input ent-input-full"
                        value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                        disabled={saving}
                        onChange={(e) =>
                          updateTask({ dueDate: e.target.value || null })
                        }
                      />
                      <Calendar size={16} className="ent-date-field-icon" aria-hidden />
                    </div>
                  ) : (
                    <div className="ent-details-value">{formatDate(task.dueDate)}</div>
                  )}
                </div>
              </section>

              <div className="ent-details-meta-card">
                <ul className="ent-details-meta-list">
                  <li>
                    <Clock aria-hidden />
                    <div>
                      <strong>Created</strong>
                      <span>{formatDateTime(task.createdAt)}</span>
                    </div>
                  </li>
                  <li>
                    <UserCircle aria-hidden />
                    <div>
                      <strong>Last updated</strong>
                      <span>{formatDateTime(task.updatedAt)}</span>
                    </div>
                  </li>
                </ul>
              </div>
            </div>

            {isPMOrAdmin && (
              <footer className="ent-details-danger-zone">
                <button
                  type="button"
                  className="ent-details-delete-btn"
                  onClick={handleDelete}
                >
                  <Trash2 size={16} aria-hidden />
                  Delete task
                </button>
              </footer>
            )}
          </div>

          <div className="ent-details-activity">
            <h3>Recent activity</h3>
            <ul className="ent-activity-feed">
              {activityItems.length === 0 ? (
                <li className="ent-field-hint" style={{ listStyle: 'none' }}>
                  No activity yet.
                </li>
              ) : (
                activityItems.map((item) => (
                  <li key={item.id} className="ent-activity-item">
                    <span className="ent-activity-dot" aria-hidden />
                    <div className="ent-activity-body">
                      {item.text}
                      <time>{formatDateTime(item.time)}</time>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
