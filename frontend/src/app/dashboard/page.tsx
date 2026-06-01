'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/auth.context';
import { useWebSocket } from '../../context/websocket.context';
import { Plus, Search, ChevronRight } from 'lucide-react';
import { StatusPill } from '../../components/enterprise/StatusPill';
import { PriorityPill } from '../../components/enterprise/PriorityPill';
import { TaskProgressBar } from '../../components/enterprise/TaskProgressBar';
import { EntSelect } from '../../components/enterprise/EntSelect';
import {
  formatDate,
  isOverdue,
  taskKey,
  type TaskStatus,
} from '../../lib/task-utils';

export default function DashboardPage() {
  const router = useRouter();
  const { user, apiFetch } = useAuth();
  const { taskUpdateTrigger } = useWebSocket();

  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const isPMOrAdmin = user?.role === 'Admin' || user?.role === 'ProjectManager';

  const loadTasks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (priorityFilter) params.append('priority', priorityFilter);
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);
      const res = await apiFetch(`/tasks?${params.toString()}`);
      let list = res as any[];
      if (statusFilter) {
        list = list.filter((t) => t.status === statusFilter);
      }
      setTasks(list);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadTasks();
  }, [search, priorityFilter, statusFilter, sortBy, sortOrder, user, taskUpdateTrigger]);

  const stats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === 'ToDo').length,
    inProgress: tasks.filter((t) => t.status === 'InProgress').length,
    completed: tasks.filter((t) => t.status === 'Completed').length,
  };

  const openTask = (id: number) => {
    router.push(`/dashboard/tasks/${id}`);
  };

  return (
    <>
      {isPMOrAdmin && (
        <div className="ent-page-actions">
          <Link href="/dashboard/tasks/new" className="ent-btn ent-btn--primary">
            <Plus size={16} aria-hidden />
            Create task
          </Link>
        </div>
      )}

      <div className="ent-stats-grid">
        <div className="ent-stat ent-stat--primary">
          <span className="ent-stat-label">Total</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="ent-stat">
          <span className="ent-stat-label">To do</span>
          <strong>{stats.todo}</strong>
        </div>
        <div className="ent-stat ent-stat--warning">
          <span className="ent-stat-label">In progress</span>
          <strong>{stats.inProgress}</strong>
        </div>
        <div className="ent-stat ent-stat--success">
          <span className="ent-stat-label">Completed</span>
          <strong>{stats.completed}</strong>
        </div>
      </div>

      <div className="ent-toolbar">
        <div className="ent-toolbar-filters">
          <div className="ent-input-wrap">
            <Search size={16} aria-hidden />
            <input
              className="ent-input ent-input--search"
              placeholder="Search tasks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <EntSelect
            aria-label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'ToDo', label: 'To Do' },
              { value: 'InProgress', label: 'In Progress' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
          <EntSelect
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: '', label: 'All priorities' },
              { value: 'Low', label: 'Low' },
              { value: 'Medium', label: 'Medium' },
              { value: 'High', label: 'High' },
            ]}
          />
          <EntSelect
            aria-label="Sort by"
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'createdAt', label: 'Created date' },
              { value: 'dueDate', label: 'Due date' },
            ]}
          />
          <EntSelect
            aria-label="Sort order"
            value={sortOrder}
            onChange={setSortOrder}
            options={[
              { value: 'desc', label: 'Newest first' },
              { value: 'asc', label: 'Oldest first' },
            ]}
          />
        </div>
      </div>

      <div className="ent-table-wrap">
        {loading && tasks.length === 0 ? (
          <div className="ent-empty">Loading tasks…</div>
        ) : tasks.length === 0 ? (
          <div className="ent-empty">No tasks match your filters.</div>
        ) : (
          <table className="ent-table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Summary</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Due date</th>
                <th aria-hidden style={{ width: 32 }} />
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr
                  key={task.id}
                  className="ent-table-row-clickable"
                  onClick={() => openTask(task.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openTask(task.id);
                    }
                  }}
                  tabIndex={0}
                  role="link"
                  aria-label={`Open task ${task.title}`}
                >
                  <td>
                    <span className="ent-table-key">{taskKey(task.id)}</span>
                  </td>
                  <td>
                    <span className="ent-table-link" style={{ fontWeight: 600 }}>
                      {task.title}
                    </span>
                    {task._count?.comments > 0 && (
                      <span className="ent-pill ent-pill--muted" style={{ marginLeft: 8, fontSize: 10 }}>
                        {task._count.comments} comments
                      </span>
                    )}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <TaskProgressBar task={task} size="sm" />
                  </td>
                  <td>
                    <StatusPill status={task.status as TaskStatus} />
                  </td>
                  <td>
                    <PriorityPill priority={task.priority} />
                  </td>
                  <td>{task.assignee?.name ?? 'Unassigned'}</td>
                  <td
                    className={
                      isOverdue(task.dueDate, task.status) ? 'ent-overdue' : ''
                    }
                  >
                    {formatDate(task.dueDate)}
                  </td>
                  <td>
                    <ChevronRight size={16} style={{ color: 'var(--ent-text-muted)' }} aria-hidden />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
