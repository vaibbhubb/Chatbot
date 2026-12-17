"use client";

import { useState } from 'react';

import AuthShell, { AuthNotice, StepIndicator } from '../components/AuthShell';
import styles from '../components/auth.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendCode = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch('/api/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.error || 'We could not send a reset code. Please try again.');
        return;
      }

      setEmail(email.trim().toLowerCase());
      setMessage(data.message);
      setStep(2);
    } catch {
      setError('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setError('');

    if (otp.length !== 6) {
      setError('Please enter the full 6-digit code.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, password }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.error || 'We could not reset your password. Please try again.');
        return;
      }

      setMessage(data.message);
      setPassword('');
      setConfirmPassword('');
      setStep(3);
    } catch {
      setError('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const description = ['We’ll email you a 6-digit code to reset your password.', 'Enter the code from your inbox and choose a new password.', 'You can now sign in with your new password.'][step - 1];

  return (
    <AuthShell title={step === 3 ? 'Password reset' : 'Reset your password'} description={description} footer={step !== 3 && <>Remembered it? <a href="/login">Back to sign in</a></>}>
      {step < 3 && <StepIndicator step={step} labels={['Your email', 'New password']} />}
      {step === 1 && (
        <form onSubmit={handleSendCode} className={styles.form} aria-busy={loading}>
          <div className={styles.field}>
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <AuthNotice error>{error}</AuthNotice>
          <button type="submit" className={styles.submit} disabled={loading}>{loading ? 'Sending code…' : 'Send reset code'}</button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={handleResetPassword} className={styles.form} aria-busy={loading}>
          <AuthNotice>{message} Check <strong>{email}</strong> for the code. It expires in 10 minutes.</AuthNotice>
          <div className={styles.field}>
            <label htmlFor="otp">Reset code</label>
            <input id="otp" name="otp" className={styles.otp} type="text" inputMode="numeric" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} required autoComplete="one-time-code" />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">New password</label>
            <input id="password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} aria-describedby="password-hint" autoComplete="new-password" />
            <p id="password-hint" className={styles.hint}>Use at least 8 characters.</p>
          </div>
          <div className={styles.field}>
            <label htmlFor="confirm-password">Confirm new password</label>
            <input id="confirm-password" name="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
          </div>
          <AuthNotice error>{error}</AuthNotice>
          <button type="submit" className={styles.submit} disabled={loading}>{loading ? 'Resetting password…' : 'Reset password'}</button>
          <button type="button" className={styles.textAction} disabled={loading} onClick={() => { setStep(1); setError(''); setMessage(''); setOtp(''); setPassword(''); setConfirmPassword(''); }}>Use a different email address</button>
        </form>
      )}
      {step === 3 && <a href="/login" className={styles.submit}>Go to sign in</a>}
    </AuthShell>
  );
}
