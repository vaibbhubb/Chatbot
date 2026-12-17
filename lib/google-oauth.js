import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';

const ISSUER = 'https://accounts.google.com';
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const callbackPath = '/api/auth/google/callback';
const production = process.env.NODE_ENV === 'production';
const publicOrigin = 'https://chat.vaibbhubb.in';
export const flowCookie = production ? '__Host-google_oauth' : 'google_oauth_dev';
export const flowCookieOptions = { httpOnly: true, sameSite: 'lax', secure: production, path: '/', maxAge: 600 };

export function googleConfig() {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, JWT_SECRET: sessionSecret } = process.env;
  if (!clientId || !clientSecret || !sessionSecret) return null;
  const origin = production ? publicOrigin : 'http://localhost:3000';
  return {
    clientId,
    clientSecret,
    origin,
    redirectUri: new URL(callbackPath, origin).href,
    flowKey: createHmac('sha256', sessionSecret).update('chat/google-oauth/flow/v1').digest(),
  };
}

const random = () => randomBytes(32).toString('base64url');
const challenge = (value) => createHash('sha256').update(value).digest('base64url');

export function startFlow(userId = null) {
  return { state: random(), nonce: random(), verifier: random(), linkUserId: userId };
}

export function authorizationUrl(config, flow) {
  const url = new URL('/o/oauth2/v2/auth', ISSUER);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email',
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: challenge(flow.verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return url;
}

export function signFlow(config, flow) {
  return new SignJWT(flow)
    .setProtectedHeader({ alg: 'HS256', typ: 'google-oauth-flow+jwt' })
    .setAudience(config.clientId)
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(config.flowKey);
}

export async function readFlow(config, token, state) {
  if (!token || typeof state !== 'string' || state.length !== 43) return null;
  try {
    const { payload } = await jwtVerify(token, config.flowKey, {
      algorithms: ['HS256'], typ: 'google-oauth-flow+jwt', audience: config.clientId,
      requiredClaims: ['exp', 'iat'],
    });
    if (typeof payload.state !== 'string' || payload.state.length !== 43 ||
        !timingSafeEqual(Buffer.from(payload.state), Buffer.from(state))) return null;
    return payload;
  } catch {
    return null;
  }
}

export function identityFromClaims(payload, nonce, clientId) {
  if (payload.nonce !== nonce || (payload.azp !== undefined && payload.azp !== clientId) ||
      (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== clientId) ||
      typeof payload.sub !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(payload.sub) ||
      typeof payload.email !== 'string' || !/^[^@\s]+@[^@\s]+$/.test(payload.email) ||
      payload.email.length > 254 || payload.email_verified !== true) {
    throw new Error('Invalid Google identity');
  }
  const email = payload.email.trim().toLowerCase();
  return {
    subject: payload.sub,
    email,
    authoritativeEmail: email.endsWith('@gmail.com') || (typeof payload.hd === 'string' && !!payload.hd),
  };
}

export async function getGoogleIdentity(config, flow, code) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: config.redirectUri, grant_type: 'authorization_code', code_verifier: flow.verifier,
    }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Google token exchange failed');
  const { id_token: token } = await response.json();
  if (typeof token !== 'string') throw new Error('Missing Google ID token');
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'], issuer: [ISSUER, 'accounts.google.com'], audience: config.clientId,
    requiredClaims: ['exp', 'iat', 'sub'],
  });
  return identityFromClaims(payload, flow.nonce, config.clientId);
}
