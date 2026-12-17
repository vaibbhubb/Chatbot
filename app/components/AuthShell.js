import Image from 'next/image';
import Link from "next/link";
import styles from './auth.module.css';

export function BrandMark() {
  return <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="m8 10 6 13 4-8m1-5 3 7 3-7" stroke="#0b0d09" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export default function AuthShell({ title, description, children, footer }) {
  return (
    <main className={styles.shell}>
      <div className={styles.story}>
        <Link href="/" className={styles.brand}><span><BrandMark /></span> AI Vaibhav</Link>
        <div className={styles.artwork} aria-hidden="true">
          <div className={styles.halo}><i/><i/><i/><i/><i/><div className={styles.core}><BrandMark /></div></div>
          <span className={styles.artLabel}>01 &nbsp; / &nbsp; THE CHAT ROOM</span>
        </div>
        <div className={styles.storyCopy}>
          <p className={styles.eyebrow}>A PERSONAL AI PROJECT</p>
          <p className={styles.headline}>Meet Vaibhav’s<br/><em>AI side.</em></p>
          <p className={styles.prose}>Ask about his work, projects, or the ideas he’s exploring. You’re chatting with an AI, not Vaibhav in real time.</p>
        </div>
      </div>
      <div className={styles.formArea}>
        <section className={styles.panel} aria-labelledby="auth-heading">
          <h1 id="auth-heading">{title}</h1>
          <p className={styles.description}>{description}</p>
          {children}
          {footer && <p className={styles.footer}>{footer}</p>}
        </section>
      </div>
    </main>
  );
}

export function GoogleOption({ error }) {
  return (
    <>
      <div className={styles.google}>
        <a href="/api/auth/google">
          <Image src="/google-sign-in.png" alt="Sign in with Google" width={180} height={40} unoptimized />
        </a>
        {error && <AuthNotice error>{error}</AuthNotice>}
      </div>
      <div className={styles.divider}>or use email</div>
    </>
  );
}

export function AuthNotice({ children, error = false }) {
  return children ? <p role={error ? 'alert' : 'status'} className={error ? styles.error : styles.notice}>{children}</p> : null;
}

export function StepIndicator({ step, labels }) {
  return (
    <ol className={styles.steps} aria-label="Progress">
      {labels.map((label, index) => (
        <li key={label} aria-current={step === index + 1 ? 'step' : undefined}>
          <span aria-hidden="true">{step > index + 1 ? '✓' : index + 1}</span>{label}
        </li>
      ))}
    </ol>
  );
}
