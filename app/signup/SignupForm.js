"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import AuthShell, { AuthNotice, GoogleOption, StepIndicator } from '../components/AuthShell';
import styles from '../components/auth.module.css';

export default function SignupForm({ googleEnabled }) {
  const router = useRouter();

  // Step 1 fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');

  // Step 2 fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1 = details, 2 = verify OTP

  // Step 1: Send OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (username.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.success) {
        setStep(2);
      } else {
        setError(data.error || 'Failed to send OTP. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP + Create account
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 1) {
      setError('Password cannot be empty.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (otp.length !== 6) {
      setError('Please enter the full 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, otp }),
      });

      const data = await response.json();

      if (data.success) {
        // Auto-logged in — redirect to chat
        router.push('/chat');
      } else {
        setError(data.error || 'Verification failed. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={step === 1 ? 'Create an account' : 'Verify your email'} description={step === 1 ? 'Create an account to start chatting with AI Vaibhav.' : 'Enter the code from your inbox and choose a password.'} footer={<>Already have an account? <a href="/login">Sign in</a></>}>
      {step === 1 && googleEnabled && <GoogleOption />}
      <StepIndicator step={step} labels={['Your details', 'Verify email']} />
      {step === 1 ? (
        <form onSubmit={handleSendOTP} className={styles.form} aria-busy={loading}>
          <div className={styles.field}>
            <label htmlFor="username">Username</label>
            <input id="username" name="username" type="text" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="username-hint" required minLength={3} />
            <p id="username-hint" className={styles.hint}>Use at least 3 letters, numbers or underscores.</p>
          </div>
          <div className={styles.field}>
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <AuthNotice error>{error}</AuthNotice>
          <button type="submit" id="send-otp-btn" className={styles.submit} disabled={loading}>{loading ? 'Sending code…' : 'Send verification code'}</button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOTP} className={styles.form} aria-busy={loading}>
          <AuthNotice>We sent a 6-digit code to <strong>{email}</strong>.</AuthNotice>
          <div className={styles.field}>
            <label htmlFor="otp">Verification code</label>
            <input id="otp" name="otp" className={styles.otp} type="text" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} required />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label htmlFor="confirm-password">Confirm password</label>
            <input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          </div>
          <AuthNotice error>{error}</AuthNotice>
          <button type="submit" id="create-account-btn" className={styles.submit} disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
          <button type="button" className={styles.textAction} disabled={loading} onClick={() => { setStep(1); setError(''); setOtp(''); setPassword(''); setConfirmPassword(''); }}>Change your details</button>
        </form>
      )}
    </AuthShell>
  );
}
