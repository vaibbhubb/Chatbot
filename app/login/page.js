import { googleConfig } from '../../lib/google-oauth';
import LoginForm from './LoginForm';

export const metadata = { title: 'Sign in | AI Vaibhav' };

const messages = new Map([
  ['existing', 'That email already has an account. Sign in with your password, then open Settings → Connect Google.'],
  ['verify_email', 'For a Google account with a non-Gmail, non-Workspace address, sign up with email first, then connect Google in Settings.'],
  ['cancelled', 'Google sign-in was cancelled. You can try again or sign in with your password.'],
  ['retry', 'Google sign-in could not be completed. Please try again.'],
]);

export default async function LoginPage({ searchParams }) {
  const { google } = await searchParams;
  return <LoginForm googleEnabled={!!googleConfig()} googleError={messages.get(google)} />;
}
