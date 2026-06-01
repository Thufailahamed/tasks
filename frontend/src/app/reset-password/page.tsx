'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/auth.context';
import { ShieldCheck, LogOut, Check, X, RefreshCw, ArrowLeft } from 'lucide-react';

export default function ResetPasswordPage() {
  const { user, apiFetch, updateUserContext, logout } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const [hasMinLength, setHasMinLength] = useState(false);
  const [hasLetter, setHasLetter] = useState(false);
  const [hasNumber, setHasNumber] = useState(false);
  const [hasSpecial, setHasSpecial] = useState(false);

  useEffect(() => {
    setHasMinLength(newPassword.length >= 8);
    setHasLetter(/[A-Za-z]/.test(newPassword));
    setHasNumber(/\d/.test(newPassword));
    setHasSpecial(/[@$!%*#?&]/.test(newPassword));
  }, [newPassword]);

  const isFormValid = hasMinLength && hasLetter && hasNumber && hasSpecial && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) {
      setError('Please ensure your password meets all complexity rules.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ newPassword })
      });

      setSuccess(true);
      setTimeout(() => {
        updateUserContext({ mustResetPassword: false });
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const policyRow = (ok: boolean, label: string) => (
    <div className={`authPolicyRow ${ok ? 'authPolicyRow--ok' : 'authPolicyRow--pending'}`}>
      {ok ? <Check size={14} /> : <X size={14} />}
      <span>{label}</span>
    </div>
  );

  return (
    <div className="authPage">
      <div className="authPageAmbient" aria-hidden />
      <Link href="/" className="authPageHomePill">
        AuraTask
      </Link>

      <div className="authPageCenter">
        <div className="authCard animated-fade">
          <Link href="/login" className="loginPageBack">
            <ArrowLeft size={14} aria-hidden />
            Back to sign in
          </Link>

          <header className="authCardHeader">
            <ShieldCheck size={48} aria-hidden />
            <h2>Reset Your Password</h2>
            <p>
              Hi <strong>{user?.name}</strong>, for security reasons you must change your temporary password before accessing the workspace.
            </p>
          </header>

          {error && (
            <div className="alert-banner" style={{ margin: 0 }}>
              <X size={18} aria-hidden />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="authSuccess">
              <Check size={36} aria-hidden />
              <h3>Password Saved</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Entering workspace…</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" htmlFor="new-pass-input">New Password</label>
                <input
                  id="new-pass-input"
                  className="input-field"
                  type="password"
                  placeholder="Enter new secure password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>

              <div className="input-group" style={{ marginBottom: 0 }}>
                <label className="input-label" htmlFor="confirm-pass-input">Confirm Password</label>
                <input
                  id="confirm-pass-input"
                  className="input-field"
                  type="password"
                  placeholder="Verify new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>

              <div className="authPolicyPanel">
                <div className="authPolicyPanelTitle">Password requirements</div>
                {policyRow(hasMinLength, 'At least 8 characters long')}
                {policyRow(hasLetter, 'Contains a letter')}
                {policyRow(hasNumber, 'Contains a number')}
                {policyRow(hasSpecial, 'Contains special symbol (@$!%*#?&)')}
                {policyRow(!!newPassword && newPassword === confirmPassword, 'Passwords match')}
              </div>

              <div className="authActions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={logout}
                  disabled={loading}
                >
                  <LogOut size={16} aria-hidden />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                  disabled={!isFormValid || loading}
                >
                  {loading ? (
                    <>
                      <RefreshCw size={16} className="spinning" aria-hidden />
                      Updating…
                    </>
                  ) : (
                    'Update Password'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
