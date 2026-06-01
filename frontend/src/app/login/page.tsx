'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/auth.context';
import Link from 'next/link';
import { API_URL } from '../../lib/config';
import {
  Lock,
  Mail,
  ChevronRight,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Shield,
  Sparkles,
  Check,
} from 'lucide-react';

const MOCK_PROFILES = [
  {
    name: 'System Administrator',
    email: 'admin@tms.com',
    password: 'AdminPassword1!',
    role: 'Project Manager',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
  },
];

const HERO_POINTS = [
  'Real-time Kanban boards and task lists',
  'Automated triggers and custom pipelines',
  'Grounded team insights and burndown analytics',
];

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid email or password');
      }

      login(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Network connection failed.');
    } finally {
      setLoading(false);
    }
  };

  const selectProfile = (profileEmail: string, profilePass: string) => {
    setEmail(profileEmail);
    setPassword(profilePass);
    setError(null);
  };

  return (
      <div className="loginPage">
        <div className="loginPageAmbient" aria-hidden />

        <Link href="/" className="loginPageHomePill">
          AuraTask
        </Link>

        <div className="loginPageShell">
          <section className="loginPageHero" aria-label="AuraTask">
            <p className="loginPageEyebrow">
              <Sparkles size={14} aria-hidden />
              Next-Gen Task Management
            </p>

            <h1 className="loginPageHeroTitle">
              Your team&apos;s workspace,
              <em> one secure flow.</em>
            </h1>

            <p className="loginPageHeroLead">
              Sign in to manage sprint tasks, configure automations, review pipelines, and access real-time collaboration.
            </p>

            <ul className="loginPageHeroList">
              {HERO_POINTS.map(point => (
                <li key={point}>
                  <Check size={16} aria-hidden />
                  {point}
                </li>
              ))}
            </ul>

            <div className="loginPageTrust">
              <span>
                <Shield size={13} aria-hidden />
                TLS 1.3
              </span>
              <span>Zero-knowledge security</span>
              <span>RBAC &amp; audit trails</span>
            </div>

            <p className="loginPageCopyright">
              &copy; {new Date().getFullYear()} AuraTask
            </p>
          </section>

          <aside className="loginPageAside" aria-label="Sign in">
            <div className="loginPageCard">
              <Link href="/" className="loginPageBack">
                <ArrowLeft size={14} aria-hidden />
                Back to home
              </Link>

              <header className="loginPageCardHead">
                <h2>Welcome back</h2>
                <p>Sign in to your team workspace.</p>
              </header>

              {error && (
                <div className="loginPageError" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              <form className="loginPageForm" onSubmit={handleSubmit}>
                <div className="loginPageField">
                  <label htmlFor="email-input">Email</label>
                  <div className="loginPageInputWrap">
                    <Mail size={16} aria-hidden />
                    <input
                      id="email-input"
                      className="loginPageInput"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="loginPageField">
                  <label htmlFor="password-input">Password</label>
                  <div className="loginPageInputWrap">
                    <Lock size={16} aria-hidden />
                    <input
                      id="password-input"
                      className="loginPageInput"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      disabled={loading}
                    />
                  </div>
                </div>

                <button type="submit" className="loginPageSubmit" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 size={16} className="spinIcon" aria-hidden />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ChevronRight size={16} aria-hidden />
                    </>
                  )}
                </button>
              </form>

              <div className="loginPageProfiles">
                <span className="loginPageProfilesLabel">Quick sign-in</span>
                {MOCK_PROFILES.map(p => (
                  <button
                    key={p.email}
                    type="button"
                    className={`loginPageProfileBtn${email === p.email ? ' is-active' : ''}`}
                    onClick={() => selectProfile(p.email, p.password)}
                    disabled={loading}
                  >
                    <img src={p.avatar} alt="" width={36} height={36} style={{ borderRadius: '50%' }} />
                    <div style={{ textAlign: 'left' }}>
                      <strong>{p.name}</strong>
                      <span>{p.role}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
  );
}
