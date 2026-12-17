import { googleConfig } from '../../lib/google-oauth';
import SignupForm from './SignupForm';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Create an account | AI Vaibhav' };

export default function SignupPage() {
  return <SignupForm googleEnabled={!!googleConfig()} />;
}
