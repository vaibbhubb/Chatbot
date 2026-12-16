import { redirect } from 'next/navigation';
import { getSession } from '../../lib/session';
import ChatUI from './ChatUI';
import { googleConfig } from '../../lib/google-oauth';

export const metadata = {
  title: 'Chat with AI Vaibhav',
  description: "Talk to Vaibhav's personal AI clone.",
};

const googleMessages = new Map([
  ['linked', 'Google is now connected to your account.'],
  ['link_email', 'Choose a Google account with the same email as your chat account.'],
  ['link_conflict', 'This chat account or Google account is already linked to a different account.'],
  ['cancelled', 'Connecting Google was cancelled.'],
  ['retry', 'Could not connect Google. Please try again.'],
]);

export default async function ChatPage({ searchParams }) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  const { google } = await searchParams;
  return <ChatUI username={session.username} googleEnabled={!!googleConfig()} googleMessage={googleMessages.get(google)} />;
}