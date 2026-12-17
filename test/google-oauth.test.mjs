import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import test from 'node:test';
import { authorizationUrl, identityFromClaims, readFlow, signFlow, startFlow } from '../lib/google-oauth.js';

const config = {
  clientId: 'test-client',
  redirectUri: 'https://chat.vaibbhubb.in/api/auth/google/callback',
  flowKey: randomBytes(32),
};
const claims = {
  sub: '1234567890', email: 'Visitor@gmail.com', email_verified: true,
  nonce: 'expected', aud: config.clientId,
};

test('start sends the registered redirect, minimal scopes, state, nonce and only the PKCE challenge', () => {
  const flow = startFlow();
  const url = authorizationUrl(config, flow);
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'), config.redirectUri);
  assert.equal(url.searchParams.get('scope'), 'openid email');
  assert.equal(url.searchParams.get('state'), flow.state);
  assert.equal(url.searchParams.get('nonce'), flow.nonce);
  assert.equal(url.searchParams.get('code_challenge'), createHash('sha256').update(flow.verifier).digest('base64url'));
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(!url.href.includes(flow.verifier));
});

test('callback requires the signed flow cookie and matching state, bound to the app', async () => {
  const flow = startFlow('123');
  const token = await signFlow(config, flow);
  assert.equal((await readFlow(config, token, flow.state)).linkUserId, '123');
  assert.equal(await readFlow(config, token, startFlow().state), null);
  assert.equal(await readFlow(config, undefined, flow.state), null);
  assert.equal(await readFlow({ ...config, clientId: 'other' }, token, flow.state), null);
});

test('stable subject is required, along with email verification and nonce', () => {
  assert.deepEqual(identityFromClaims(claims, 'expected', config.clientId), {
    subject: '1234567890', email: 'visitor@gmail.com', authoritativeEmail: true,
  });
  for (const invalid of [{ nonce: 'other' }, { email_verified: false }, { sub: '' }, { azp: 'other' }]) {
    assert.throws(() => identityFromClaims({ ...claims, ...invalid }, 'expected', config.clientId));
  }
  assert.throws(() => identityFromClaims({ ...claims, aud: ['test-client', 'other'] }, 'expected', config.clientId));
});

test('third-party email requires existing local verification before linking', () => {
  const external = { ...claims, email: 'visitor@example.org' };
  assert.equal(identityFromClaims(external, 'expected', config.clientId).authoritativeEmail, false);
  assert.equal(identityFromClaims({ ...external, hd: 'example.org' }, 'expected', config.clientId).authoritativeEmail, true);
});
