import { NextResponse } from 'next/server';
import { authorizationUrl, flowCookie, flowCookieOptions, googleConfig, signFlow, startFlow } from '../../../../lib/google-oauth';
import { getSession } from '../../../../lib/session';

export async function GET(request) {
  const config = googleConfig();
  if (!config) return new Response('Google sign-in is not configured.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const link = request.nextUrl.searchParams.get('mode') === 'link';

  // Keep the OAuth cookie and the registered callback on the same host.
  if (request.headers.get('host') !== new URL(config.origin).host) {
    return NextResponse.redirect(new URL(link ? '/chat' : '/login', config.origin));
  }
  const session = await getSession();
  if (link && !session?.userId) return NextResponse.redirect(new URL('/login', config.origin));
  if (!link && session?.userId) return NextResponse.redirect(new URL('/chat', config.origin));

  const flow = startFlow(link ? String(session.userId) : null);
  const response = NextResponse.redirect(authorizationUrl(config, flow));
  response.cookies.set(flowCookie, await signFlow(config, flow), flowCookieOptions);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
