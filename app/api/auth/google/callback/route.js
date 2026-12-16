import { NextResponse } from 'next/server';
import { flowCookie, flowCookieOptions, getGoogleIdentity, googleConfig, readFlow } from '../../../../../lib/google-oauth';
import { resolveGoogleAccount } from '../../../../../lib/google-accounts';
import { createSession, getSession } from '../../../../../lib/session';

export async function GET(request) {
  const config = googleConfig();
  if (!config) return new Response('Google sign-in is not configured.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const params = request.nextUrl.searchParams;
  const flow = await readFlow(config, request.cookies.get(flowCookie)?.value, params.get('state'));
  const link = typeof flow?.linkUserId === 'string';

  function finish(path, result) {
    const url = new URL(path, config.origin);
    if (result) url.searchParams.set('google', result);
    const response = NextResponse.redirect(url);
    response.cookies.set(flowCookie, '', { ...flowCookieOptions, maxAge: 0 });
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  }

  if (!flow) return finish('/login', 'retry');
  const failurePath = link ? '/chat' : '/login';
  if (params.has('error')) return finish(failurePath, 'cancelled');
  const code = params.get('code');
  if (!code || code.length > 2048) return finish(failurePath, 'retry');

  try {
    const session = await getSession();
    if (link && (!session?.userId || String(session.userId) !== flow.linkUserId)) return finish('/login', 'retry');
    if (!link && session?.userId) return finish('/chat');

    const identity = await getGoogleIdentity(config, flow, code);
    const { user, reason } = await resolveGoogleAccount(identity, link ? flow.linkUserId : null);
    if (!user) return finish(failurePath, reason);

    if (!link) await createSession({ userId: user.id, username: user.username });
    return finish('/chat', link ? 'linked' : undefined);
  } catch (error) {
    // Do not log codes, credentials, tokens, emails, or provider payloads.
    console.error('Google sign-in failed:', error?.code ?? 'oauth_callback_failed');
    return finish(failurePath, 'retry');
  }
}
