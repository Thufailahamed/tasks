'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/auth.context';
import { useWebSocket } from '../../context/websocket.context';
import { LayoutList, Users, Bell, LogOut, ChevronRight } from 'lucide-react';
import { useState, useRef, useEffect, useMemo } from 'react';

function getPageMeta(pathname: string): { title: string; subtitle?: string } {
  if (pathname === '/dashboard') {
    return { title: 'Tasks', subtitle: 'Overview of all work items' };
  }
  if (pathname === '/dashboard/tasks/new') {
    return { title: 'Create task', subtitle: 'Add a new work item' };
  }
  if (pathname.startsWith('/dashboard/tasks/')) {
    return { title: 'Task details', subtitle: 'View and update this work item' };
  }
  if (pathname.startsWith('/admin')) {
    return { title: 'User management', subtitle: 'Accounts and access control' };
  }
  return { title: 'Workspace' };
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, clearNotifications } = useWebSocket();
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const pageMeta = useMemo(() => getPageMeta(pathname), [pathname]);

  const roleLabel =
    user?.role === 'ProjectManager' ? 'Project Manager' : user?.role ?? '';

  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ?? 'U';

  const navItems = [
    {
      href: '/dashboard',
      label: 'Tasks',
      icon: LayoutList,
      match: (p: string) => p === '/dashboard' || p.startsWith('/dashboard/tasks'),
    },
    ...(user?.role === 'Admin'
      ? [
          {
            href: '/admin',
            label: 'Users',
            icon: Users,
            match: (p: string) => p.startsWith('/admin'),
          },
        ]
      : []),
  ];

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    setNotifOpen(false);
  }, [pathname]);

  return (
    <div className="enterprise-app">
      <aside className="ent-sidebar" aria-label="Main navigation">
        <div className="ent-sidebar-logo">
          <span className="ent-sidebar-logo-icon" aria-hidden>
            AT
          </span>
          <div className="ent-sidebar-brand">
            <strong>AuraTask</strong>
            <small>Work management</small>
          </div>
        </div>

        <nav className="ent-sidebar-nav" aria-label="Workspace">
          <p className="ent-nav-section-title">Menu</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`ent-nav-item${active ? ' ent-nav-item--active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="ent-nav-item-icon" aria-hidden>
                  <Icon size={18} strokeWidth={2} />
                </span>
                <span className="ent-nav-item-label">{item.label}</span>
                {active && <ChevronRight size={14} className="ent-nav-item-chevron" aria-hidden />}
              </Link>
            );
          })}
        </nav>

        <div className="ent-sidebar-footer">
          <div className="ent-sidebar-user">
            <div className="ent-avatar ent-avatar--sidebar" aria-hidden>
              {initials}
            </div>
            <div className="ent-sidebar-user-info">
              <strong title={user?.name}>{user?.name}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="ent-main">
        <header className="ent-topbar">
          <div className="ent-topbar-left">
            <div className="ent-topbar-titles">
              <h1 className="ent-topbar-title">{pageMeta.title}</h1>
              {pageMeta.subtitle && (
                <p className="ent-topbar-subtitle">{pageMeta.subtitle}</p>
              )}
            </div>
          </div>

          <div className="ent-topbar-right">
            <div className="ent-topbar-cluster" ref={notifRef}>
              <button
                type="button"
                className="ent-icon-btn"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
              >
                <Bell size={18} strokeWidth={2} />
                {unreadCount > 0 && (
                  <span className="ent-notif-badge" aria-hidden>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="ent-notif-panel" role="dialog" aria-label="Notifications">
                  <div className="ent-notif-panel-header">
                    <h3>Notifications</h3>
                    {notifications.length > 0 && (
                      <button type="button" className="ent-notif-clear" onClick={clearNotifications}>
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="ent-notif-panel-body">
                    {notifications.length === 0 ? (
                      <p className="ent-notif-empty">You&apos;re all caught up.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={`ent-notif-item${n.read ? '' : ' ent-notif-item--unread'}`}
                          onClick={() => markAsRead(n.id)}
                        >
                          {!n.read && <span className="ent-notif-dot" aria-hidden />}
                          <div className="ent-notif-content">
                            <p>{n.message}</p>
                            <time>
                              {new Date(n.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </time>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="ent-topbar-divider" aria-hidden />

            <div className="ent-user-chip">
              <div className="ent-avatar ent-avatar--sm" aria-hidden>
                {initials}
              </div>
              <div className="ent-user-chip-text">
                <span className="ent-user-chip-name" title={user?.name}>
                  {user?.name}
                </span>
                <span className="ent-user-chip-role">{roleLabel}</span>
              </div>
            </div>

            <button type="button" className="ent-signout-btn" onClick={logout}>
              <LogOut size={16} strokeWidth={2} aria-hidden />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <div className="ent-content">{children}</div>
      </div>
    </div>
  );
}
