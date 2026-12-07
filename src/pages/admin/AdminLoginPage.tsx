import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import PageMeta from '../../components/PageMeta';
import SetupNotice from '../../components/admin/SetupNotice';

export default function AdminLoginPage() {
  const {
    session,
    user,
    isAdmin,
    loading: authLoading,
    authError,
    authSchemaMissing,
    refreshAuth,
    signOut,
  } = useAuth();
  const { settings, schemaMissing, refreshSite } = useSite();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authLoading && session && isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signErr) {
        setError(signErr.message);
        return;
      }
      const isOk = await refreshAuth();
      if (isOk) {
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecheck = async () => {
    setRechecking(true);
    try {
      await refreshSite(false);
      const ok = await refreshAuth();
      if (ok) {
        navigate('/admin/dashboard', { replace: true });
      }
    } finally {
      setRechecking(false);
    }
  };

  const registerOwnerSql = user
    ? `insert into public.admin_users (user_id, email, full_name, role, is_active)
values ('${user.id}', '${user.email ?? 'owner@kjlfurnitures.com'}', 'KJL Owner', 'owner', true)
on conflict (user_id) do update set is_active = true, role = 'owner';`
    : '';

  const copySql = async () => {
    if (!registerOwnerSql) return;
    try {
      await navigator.clipboard.writeText(registerOwnerSql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="admin-login-wrap">
      <PageMeta title={`Admin Login — ${settings.business_name}`} />
      <div className="admin-login-card" style={{ maxWidth: session ? 560 : 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <img
            src={settings.logo_url || '/flogo.png'}
            alt={settings.business_name}
            style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <h1 style={{ fontSize: '1.8rem' }}>KJL Owner Admin</h1>
            <p className="field__hint">
              Sign in to manage furniture, prices, categories, projects &amp; enquiries
            </p>
          </div>
        </div>

        <SetupNotice />

        {session && !isAdmin && (
          <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
            {authSchemaMissing || schemaMissing ? (
              <p style={{ marginBottom: 10 }}>
                Signed in as <strong>{user?.email}</strong>. Run{' '}
                <code>supabase/complete_setup.sql</code> in Supabase SQL Editor first to initialize
                the database and auto-register your owner access, then click{' '}
                <strong>Re-check Admin Access</strong>.
              </p>
            ) : (
              <>
                <p style={{ marginBottom: 8 }}>
                  {authError ||
                    'This signed-in account is not yet authorized in public.admin_users.'}
                </p>
                {registerOwnerSql && (
                  <div style={{ marginBottom: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                        Run this once in Supabase SQL Editor to authorize {user?.email}:
                      </span>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => void copySql()}
                      >
                        {copiedSql ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
                      </button>
                    </div>
                    <pre
                      style={{
                        padding: 10,
                        backgroundColor: 'var(--bg-ivory)',
                        border: '1px solid var(--line)',
                        fontSize: '0.74rem',
                        overflowX: 'auto',
                        color: 'var(--walnut-900)',
                      }}
                    >
                      {registerOwnerSql}
                    </pre>
                  </div>
                )}
              </>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn--walnut btn--sm"
                onClick={() => void handleRecheck()}
                disabled={rechecking}
              >
                <RefreshCw size={13} />
                <span>{rechecking ? 'Checking…' : 'Re-check Admin Access'}</span>
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => void signOut()}
              >
                Sign out &amp; switch account
              </button>
            </div>
          </div>
        )}

        {!session && (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
            <div className="field">
              <label className="field__label" htmlFor="admin-email">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                autoFocus
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="admin-password">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && <div className="notice-banner notice-banner--error">{error}</div>}

            <button type="submit" className="btn btn--walnut btn--lg" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign In to Dashboard'}
            </button>
          </form>
        )}

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <Link to="/" className="field__hint" style={{ textDecoration: 'underline' }}>
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
