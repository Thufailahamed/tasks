'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../../context/auth.context';
import { PriorityPill } from '../../../../components/enterprise/PriorityPill';
import { EntSelect } from '../../../../components/enterprise/EntSelect';
import type { TaskPriority } from '../../../../lib/task-utils';

type UserOption = { id: number; name: string; email: string };

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High'];

export default function CreateTaskPage() {
  const router = useRouter();
  const { apiFetch, user } = useAuth();
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [users, setUsers] = useState<UserOption[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiFetch('/users')
      .then((data) => setUsers(Array.isArray(data) ? data : []))
      .catch(() => setUsers([]));
  }, [user]);

  const assigneeName = useMemo(() => {
    if (!assigneeId) return 'Unassigned';
    return users.find((u) => String(u.id) === assigneeId)?.name ?? 'Assigned';
  }, [assigneeId, users]);

  const previewTitle = summary.trim() || 'Untitled task';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const trimmed = summary.trim();
    if (!trimmed) {
      setError('Summary is required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: trimmed,
          description: description.trim() || undefined,
          priority,
          dueDate: dueDate || undefined,
          assigneeId: assigneeId ? parseInt(assigneeId, 10) : undefined,
        }),
      });
      const id = created.task?.id ?? created.id;
      if (id) router.push(`/dashboard/tasks/${id}`);
      else router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create task.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ent-form-page">
      <nav className="ent-breadcrumb" aria-label="Breadcrumb">
        <Link href="/dashboard">Tasks</Link>
        <span className="ent-breadcrumb-sep" aria-hidden>
          /
        </span>
        <span className="ent-breadcrumb-current">Create task</span>
      </nav>

      <div className="ent-form-layout">
        <div className="ent-form-main">
          <form className="ent-form-panel" onSubmit={handleSubmit} noValidate>
            <header className="ent-form-panel-header">
              <h2>New work item</h2>
              <p>
                Capture what needs to be done, who owns it, and when it is due.
                You can refine details on the task page after creation.
              </p>
            </header>

            <div className="ent-form-panel-body">
              {error ? (
                <div className="ent-alert ent-alert--error" role="alert" style={{ marginBottom: 20 }}>
                  {error}
                </div>
              ) : null}

              <section className="ent-form-section" aria-labelledby="section-overview">
                <h3 id="section-overview" className="ent-form-section-title">
                  Overview
                </h3>

                <div className="ent-field">
                  <label className="ent-label ent-label-required" htmlFor="summary">
                    Summary
                  </label>
                  <input
                    id="summary"
                    className="ent-input ent-input-full"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Brief description of the work"
                    autoFocus
                    maxLength={200}
                    required
                  />
                  <p className="ent-field-hint">Keep it short — one clear outcome or deliverable.</p>
                </div>

                <div className="ent-field">
                  <label className="ent-label" htmlFor="description">
                    Description
                  </label>
                  <textarea
                    id="description"
                    className="ent-textarea ent-input-full"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Acceptance criteria, steps, links, or context"
                    rows={5}
                  />
                </div>
              </section>

              <section className="ent-form-section" aria-labelledby="section-planning">
                <h3 id="section-planning" className="ent-form-section-title">
                  Planning
                </h3>

                <div className="ent-field">
                  <span className="ent-label" id="priority-label">
                    Priority
                  </span>
                  <div
                    className="ent-priority-picker"
                    role="radiogroup"
                    aria-labelledby="priority-label"
                  >
                    {PRIORITIES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={`ent-priority-option${priority === p ? ' is-active' : ''}`}
                        data-priority={p.toLowerCase()}
                        role="radio"
                        aria-checked={priority === p}
                        onClick={() => setPriority(p)}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ent-form-grid" style={{ marginTop: 18 }}>
                  <div className="ent-field">
                    <label className="ent-label" htmlFor="dueDate">
                      Due date
                    </label>
                    <input
                      id="dueDate"
                      type="date"
                      className="ent-input ent-input-full"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                    />
                  </div>

                  <div className="ent-field">
                    <label className="ent-label">Assignee</label>
                    <EntSelect
                      fullWidth
                      aria-label="Assignee"
                      value={assigneeId}
                      onChange={setAssigneeId}
                      options={[
                        { value: '', label: 'Unassigned' },
                        ...users.map((u) => ({
                          value: String(u.id),
                          label: u.name,
                        })),
                      ]}
                    />
                  </div>
                </div>
              </section>
            </div>

            <footer className="ent-form-footer">
              <p className="ent-field-hint" style={{ margin: 0 }}>
                {submitting ? 'Creating task…' : 'All changes are saved when you create the task.'}
              </p>
              <div className="ent-form-footer-actions">
                <Link href="/dashboard" className="ent-btn ent-btn--ghost">
                  Cancel
                </Link>
                <button type="submit" className="ent-btn ent-btn--primary" disabled={submitting}>
                  {submitting ? 'Creating…' : 'Create task'}
                </button>
              </div>
            </footer>
          </form>
        </div>

        <aside className="ent-form-aside" aria-label="Guidance and preview">
          <div className="ent-form-preview">
            <div className="ent-form-preview-label">Live preview</div>
            <div className="ent-form-preview-title">{previewTitle}</div>
            <div className="ent-form-preview-meta">
              <PriorityPill priority={priority} />
              {dueDate ? (
                <span className="ent-pill ent-pill--muted">
                  Due {new Date(dueDate + 'T12:00:00').toLocaleDateString(undefined, { dateStyle: 'medium' })}
                </span>
              ) : null}
              <span className="ent-pill ent-pill--muted">{assigneeName}</span>
            </div>
          </div>

          <div className="ent-form-tip">
            <h3>Writing a good task</h3>
            <ul>
              <li>Start the summary with a verb: &ldquo;Ship…&rdquo;, &ldquo;Fix…&rdquo;, &ldquo;Review…&rdquo;</li>
              <li>Put acceptance criteria in the description so reviewers know when it is done.</li>
              <li>Set priority and due date early so the board stays accurate.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
