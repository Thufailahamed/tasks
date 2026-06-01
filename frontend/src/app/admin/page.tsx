'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/auth.context';
import { useRouter } from 'next/navigation';
import { EntSelect } from '../../components/enterprise/EntSelect';
import {
  Plus,
  Search,
  UserCheck,
  UserMinus,
  Copy,
  Check,
  AlertCircle,
  Shield,
  Users,
  UserX,
  KeyRound,
} from 'lucide-react';

type AppUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  mustResetPassword?: boolean;
};

const ROLES = [
  { value: 'Collaborator', label: 'Collaborator', desc: 'Tasks assigned to them' },
  { value: 'ProjectManager', label: 'Project Manager', desc: 'Full task control' },
  { value: 'Admin', label: 'Administrator', desc: 'Users & system access' },
] as const;

function userInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function roleDisplay(role: string): string {
  if (role === 'ProjectManager') return 'Project Manager';
  return role;
}

function rolePillClass(role: string): string {
  if (role === 'Admin') return 'ent-role-pill--admin';
  if (role === 'ProjectManager') return 'ent-role-pill--pm';
  return 'ent-role-pill--collaborator';
}

export default function AdminPage() {
  const { user, apiFetch } = useAuth();
  const router = useRouter();

  const [usersList, setUsersList] = useState<AppUser[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loadingList, setLoadingList] = useState(false);

  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createRole, setCreateRole] = useState('Collaborator');
  const [creatingUser, setCreatingUser] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showCredsModal, setShowCredsModal] = useState(false);
  const [newlyCreatedUser, setNewlyCreatedUser] = useState<AppUser | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'Admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  const loadUsers = async () => {
    setLoadingList(true);
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (roleFilter) queryParams.append('role', roleFilter);
      if (statusFilter) queryParams.append('isActive', statusFilter);
      const res = await apiFetch(`/users?${queryParams.toString()}`);
      setUsersList(res);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'Admin') loadUsers();
  }, [search, roleFilter, statusFilter, user]);

  const stats = useMemo(() => {
    const active = usersList.filter((u) => u.isActive).length;
    const pendingReset = usersList.filter((u) => u.mustResetPassword).length;
    return {
      total: usersList.length,
      active,
      inactive: usersList.length - active,
      pendingReset,
    };
  }, [usersList]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim() || !createEmail.trim() || !createRole) {
      setErrorMsg('Please enter all required fields.');
      return;
    }
    setErrorMsg(null);
    setCreatingUser(true);
    try {
      const res = await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          name: createName.trim(),
          email: createEmail.trim(),
          role: createRole,
        }),
      });
      setCreateName('');
      setCreateEmail('');
      setCreateRole('Collaborator');
      setNewlyCreatedUser(res.user);
      setTempPassword(res.temporaryPassword);
      setShowCredsModal(true);
      loadUsers();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleStatus = async (targetUser: AppUser) => {
    try {
      await apiFetch(`/users/${targetUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      });
      loadUsers();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update user status');
    }
  };

  const handleRoleChange = async (targetUser: AppUser, newRole: string) => {
    if (targetUser.id === user?.id || newRole === targetUser.role) return;
    try {
      await apiFetch(`/users/${targetUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });
      loadUsers();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!user || user.role !== 'Admin') {
    return (
      <div className="ent-empty">
        <AlertCircle size={32} style={{ marginBottom: 12 }} aria-hidden />
        <p>You are not authorized to view this page.</p>
      </div>
    );
  }

  return (
    <div className="ent-admin-page">
      <div className="ent-admin-stats" aria-label="User statistics">
        <div className="ent-admin-stat ent-admin-stat--accent">
          <span className="ent-admin-stat-label">Total users</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="ent-admin-stat">
          <span className="ent-admin-stat-label">Active</span>
          <strong>{stats.active}</strong>
        </div>
        <div className="ent-admin-stat">
          <span className="ent-admin-stat-label">Inactive</span>
          <strong>{stats.inactive}</strong>
        </div>
        <div className="ent-admin-stat">
          <span className="ent-admin-stat-label">Pending password reset</span>
          <strong>{stats.pendingReset}</strong>
        </div>
      </div>

      <div className="ent-admin-layout">
        <section className="ent-form-panel" aria-labelledby="directory-heading">
          <header className="ent-form-panel-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div>
                <h2 id="directory-heading">Team directory</h2>
                <p>Search, filter, and manage accounts. Deactivated users cannot sign in.</p>
              </div>
              <span className="ent-panel-count">
                {loadingList ? 'Loading…' : `${usersList.length} shown`}
              </span>
            </div>
          </header>

          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--ent-border)' }}>
            <div className="ent-toolbar-filters" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <div className="ent-input-wrap" style={{ flex: '1 1 200px', minWidth: 180 }}>
                <Search size={16} aria-hidden />
                <input
                  className="ent-input ent-input--search"
                  placeholder="Search by name or email…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search users"
                />
              </div>
              <EntSelect
                aria-label="Filter by role"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: '', label: 'All roles' },
                  { value: 'Admin', label: 'Administrator' },
                  { value: 'ProjectManager', label: 'Project Manager' },
                  { value: 'Collaborator', label: 'Collaborator' },
                ]}
              />
              <EntSelect
                aria-label="Filter by status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: '', label: 'All status' },
                  { value: 'true', label: 'Active only' },
                  { value: 'false', label: 'Inactive only' },
                ]}
              />
            </div>
          </div>

          <div className="ent-table-wrap" style={{ border: 'none', borderRadius: 0, boxShadow: 'none' }}>
            {loadingList ? (
              <div className="ent-empty">Loading users…</div>
            ) : usersList.length === 0 ? (
              <div className="ent-empty">
                <Users size={28} style={{ marginBottom: 8, opacity: 0.5 }} aria-hidden />
                <p>No users match your filters.</p>
              </div>
            ) : (
              <table className="ent-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right', width: '38%' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((usr) => {
                    const isSelf = usr.id === user.id;
                    return (
                      <tr
                        key={usr.id}
                        className={!usr.isActive ? 'ent-user-row--inactive' : undefined}
                      >
                        <td>
                          <div className="ent-user-cell">
                            <span className="ent-user-avatar" aria-hidden>
                              {userInitials(usr.name)}
                            </span>
                            <div className="ent-user-meta">
                              <div className="ent-user-name">
                                {usr.name}
                                {isSelf && (
                                  <span className="ent-pill ent-pill--muted" style={{ marginLeft: 8, fontSize: 10 }}>
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="ent-user-email">{usr.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`ent-pill ${rolePillClass(usr.role)}`}>
                            {usr.role === 'Admin' && <Shield size={12} aria-hidden />}
                            {roleDisplay(usr.role)}
                          </span>
                        </td>
                        <td>
                          {!usr.isActive ? (
                            <span className="ent-status-dot ent-status-dot--inactive">Inactive</span>
                          ) : usr.mustResetPassword ? (
                            <span className="ent-status-dot ent-status-dot--pending">Reset required</span>
                          ) : (
                            <span className="ent-status-dot ent-status-dot--active">Active</span>
                          )}
                        </td>
                        <td>
                          <div className="ent-user-actions">
                            {isSelf ? (
                              <span className="ent-field-hint" style={{ margin: 0 }}>
                                Current account
                              </span>
                            ) : (
                              <>
                                <EntSelect
                                  className="ent-user-role-select"
                                  value={usr.role}
                                  onChange={(role) => handleRoleChange(usr, role)}
                                  aria-label={`Change role for ${usr.name}`}
                                  options={[
                                    { value: 'Collaborator', label: 'Collaborator' },
                                    { value: 'ProjectManager', label: 'Project Manager' },
                                    { value: 'Admin', label: 'Administrator' },
                                  ]}
                                />
                                <button
                                  type="button"
                                  className={`ent-btn ent-user-action-btn ${usr.isActive ? 'ent-btn--ghost' : 'ent-btn--secondary'}`}
                                  onClick={() => handleToggleStatus(usr)}
                                >
                                  {usr.isActive ? (
                                    <>
                                      <UserMinus size={14} aria-hidden /> Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck size={14} aria-hidden /> Activate
                                    </>
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <aside className="ent-admin-aside">
          <form className="ent-form-panel" onSubmit={handleCreateUser}>
            <header className="ent-form-panel-header">
              <h2>Provision user</h2>
              <p>
                Creates an account with a temporary password. The user must set a new password on first login.
              </p>
            </header>

            <div className="ent-form-panel-body">
              {errorMsg && (
                <div className="ent-alert ent-alert--error" role="alert" style={{ marginBottom: 16 }}>
                  {errorMsg}
                </div>
              )}

              <div className="ent-field">
                <label className="ent-label ent-label-required" htmlFor="create-name">
                  Full name
                </label>
                <input
                  id="create-name"
                  className="ent-input ent-input-full"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="Jane Cooper"
                  required
                  disabled={creatingUser}
                />
              </div>

              <div className="ent-field">
                <label className="ent-label ent-label-required" htmlFor="create-email">
                  Work email
                </label>
                <input
                  id="create-email"
                  type="email"
                  className="ent-input ent-input-full"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="jane@company.com"
                  required
                  disabled={creatingUser}
                />
              </div>

              <div className="ent-field">
                <span className="ent-label" id="create-role-label">
                  Role
                </span>
                <div className="ent-priority-picker" role="radiogroup" aria-labelledby="create-role-label">
                  {ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      className={`ent-priority-option${createRole === r.value ? ' is-active' : ''}`}
                      role="radio"
                      aria-checked={createRole === r.value}
                      onClick={() => setCreateRole(r.value)}
                      disabled={creatingUser}
                      title={r.desc}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <p className="ent-field-hint">
                  {ROLES.find((r) => r.value === createRole)?.desc}
                </p>
              </div>
            </div>

            <footer className="ent-form-footer">
              <p className="ent-field-hint" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={14} aria-hidden />
                Temp password shown after create
              </p>
              <button
                type="submit"
                className="ent-btn ent-btn--primary"
                disabled={creatingUser}
              >
                <Plus size={16} aria-hidden />
                {creatingUser ? 'Creating…' : 'Create user'}
              </button>
            </footer>
          </form>

          <div className="ent-form-tip" style={{ marginTop: 16 }}>
            <h3>Role guide</h3>
            <ul>
              <li><strong>Collaborator</strong> — view assigned tasks, update status, comment.</li>
              <li><strong>Project Manager</strong> — create, assign, and delete tasks.</li>
              <li><strong>Administrator</strong> — manage all users and roles.</li>
            </ul>
          </div>
        </aside>
      </div>

      {showCredsModal && (
        <div
          className="ent-modal-overlay"
          onClick={() => setShowCredsModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowCredsModal(false)}
          role="presentation"
        >
          <div
            className="ent-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="creds-title"
          >
            <header className="ent-modal-header">
              <h2 id="creds-title">Account created</h2>
            </header>
            <div className="ent-modal-body">
              <p className="ent-field-hint" style={{ marginTop: 0, marginBottom: 16 }}>
                Share these credentials through a secure channel. The user must change their password at first login.
              </p>
              <div className="ent-creds-row">
                <strong>Name:</strong> {newlyCreatedUser?.name}
              </div>
              <div className="ent-creds-row">
                <strong>Email:</strong> {newlyCreatedUser?.email}
              </div>
              <div className="ent-creds-row">
                <strong>Role:</strong> {newlyCreatedUser ? roleDisplay(newlyCreatedUser.role) : '—'}
              </div>
              <p className="ent-label" style={{ marginBottom: 4 }}>
                Temporary password
              </p>
              <div className="ent-creds-box">
                <code>{tempPassword}</code>
                <button
                  type="button"
                  className="ent-btn ent-btn--secondary"
                  onClick={handleCopyPassword}
                  aria-label="Copy password"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <footer className="ent-modal-footer">
              <button
                type="button"
                className="ent-btn ent-btn--primary"
                onClick={() => setShowCredsModal(false)}
              >
                Done
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
