"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthShell, { AuthNotice, GoogleOption } from '../components/AuthShell';
import styles from '../components/auth.module.css';

export default function LoginForm({ googleEnabled, googleError }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await response.json();

      if (data.success) {
        router.push('/chat');
      } else {
        setError(data.error || 'Login failed. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Sign in" description="Sign in to chat with AI Vaibhav." footer={<>New here? <a href="/signup">Create an account</a></>}>
      {googleEnabled && <GoogleOption error={googleError} />}
      <form onSubmit={handleLogin} className={styles.form} aria-busy={loading}>
        <div className={styles.field}>
          <label htmlFor="identifier">Username or email</label>
          <input id="identifier" name="identifier" type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoComplete="username" autoCapitalize="none" spellCheck={false} />
        </div>
        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="password">Password</label>
            <a href="/forgot-password">Forgot password?</a>
          </div>
          <input id="password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        <AuthNotice error>{error}</AuthNotice>
        <button className={styles.submit} id="login-btn" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}
