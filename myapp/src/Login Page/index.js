import React, { useEffect, useState } from 'react';
import './index.css';

const AuthContext = React.createContext({ signOut: () => {} });
export const useAuth = () => React.useContext(AuthContext);

export const isAuthenticated = (tokenKey = 'vt-auth-token') => {
  try {
    return Boolean(window.localStorage.getItem(tokenKey));
  } catch {
    return false;
  }
};

/**
 * Reusable sign-in gate. Pass an authenticate function that validates the
 * credentials with your auth service and returns a token (or { token }).
 * A token stored in localStorage is only a client-side session check; it does
 * not replace server-side authentication or authorization.
 */
export default function LoginPage({ children, authenticate, tokenKey = 'vt-auth-token' }) {
  const [status, setStatus] = useState('checking');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStatus(isAuthenticated(tokenKey) ? 'authenticated' : 'signed-out');
  }, [tokenKey]);

  const signOut = () => {
    try { window.localStorage.removeItem(tokenKey); window.localStorage.removeItem('vt-user-name'); } catch { /* Storage may be unavailable. */ }
    setStatus('signed-out');
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!authenticate) {
      setError('Connect an authentication provider to verify your sign-in.');
      return;
    }
    setBusy(true);
    try {
      const normalizedMobile = mobile.trim();
      const digitCount = normalizedMobile.replace(/\D/g, '').length;
      if (digitCount < 7 || digitCount > 15) throw new Error('Enter a valid mobile number with 7 to 15 digits.');
      const result = await authenticate({ name: name.trim(), mobile: normalizedMobile });
      const token = typeof result === 'string' ? result : result?.token;
      if (!token) throw new Error('Your sign-in provider did not return a session token.');
      window.localStorage.setItem(tokenKey, token);
      window.localStorage.setItem('vt-user-name', name.trim());
      setStatus('authenticated');
      setMobile('');
    } catch (err) {
      setError(err?.message || 'We could not verify those details. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (status === 'checking') return <main className="login-screen"><div className="login-check">Checking your session…</div></main>;
  if (status === 'authenticated') {
    if (children) return <AuthContext.Provider value={{ signOut }}>{children}</AuthContext.Provider>;
    return <main className="login-screen"><section className="login-card login-confirmation"><div className="login-brand"><span>v</span> vitaltrack</div><div className="login-checkmark">✓</div><h1>You’re signed in</h1><p>Your session is active on this device.</p><button className="login-secondary" type="button" onClick={signOut}>Sign out</button></section></main>;
  }

  return <main className="login-screen">
    <section className="login-card">
      <div className="login-brand"><span>v</span> vitaltrack</div>
      <div className="login-eyebrow">YOUR WELLNESS SPACE</div>
      <h1>Welcome back.</h1>
      <p className="login-intro">Sign in to continue your daily care.</p>
      <form onSubmit={submit}>
        <label>Your name<input type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" required /></label>
        <label>Mobile number<input type="tel" autoComplete="tel" inputMode="tel" value={mobile} onChange={e => setMobile(e.target.value)} placeholder="e.g. +1 555 123 4567" required /></label>
        {error && <div className="login-error" role="alert">{error}</div>}
        <button className="login-submit" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Sign in'} <span>→</span></button>
      </form>
      {!authenticate && <div className="login-provider-note">No sign-in provider is connected yet. Add an <code>authenticate</code> callback to validate these credentials.</div>}
      <div className="login-privacy">Local demo sign-in: a name and valid mobile number open this device session. Connect a secure auth provider to verify identity.</div>
    </section>
    <div className="login-footer">A calmer way to care for yourself.</div>
  </main>;
}
