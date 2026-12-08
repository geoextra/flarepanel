// The OAuth endpoints over HTTP: discovery, registration, the redirect to the
// dashboard, the token exchange and the 401 that points clients at sign-in.
// The crypto itself is covered by src/oauth.test.ts.

import { describe, expect, test } from 'bun:test';
import { testCoreConfig } from '../../../test/config-fixture';
import { stubAppDeps } from '../../../test/http-fixtures';
import { mcpRoutes } from './mcp.routes';
import { issueCode, readAuthorizationRequest } from './src/oauth';

const API = 'https://api.example.com';
const DASHBOARD = 'https://dashboard.example.com';
const SECRET = 'route-test-secret';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

function app(secret: string | null = SECRET) {
  const { deps } = stubAppDeps();
  const base = testCoreConfig({ dashboardUrl: DASHBOARD });
  deps.config = {
    ...base,
    auth: { ...base.auth, secret: secret ?? undefined },
  };
  return mcpRoutes(deps);
}

const get = (path: string) => new Request(`${API}${path}`);
const postJson = (path: string, body: unknown, headers = {}) =>
  new Request(`${API}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

describe('discovery', () => {
  test('serves both metadata documents', async () => {
    const routes = app();
    for (const path of [
      '/.well-known/oauth-protected-resource',
      '/.well-known/oauth-protected-resource/mcp',
    ]) {
      const res = await routes.handle(get(path));
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        resource: `${API}/mcp`,
        authorization_servers: [API],
      });
    }
    const res = await routes.handle(
      get('/.well-known/oauth-authorization-server')
    );
    expect(await res.json()).toMatchObject({
      issuer: API,
      token_endpoint: `${API}/mcp/oauth/token`,
    });
  });

  test('is absent without an auth secret', async () => {
    const routes = app(null);
    const res = await routes.handle(
      get('/.well-known/oauth-authorization-server')
    );
    expect(res.status).toBe(404);
  });
});

describe('/mcp without a token', () => {
  test('a tool call is 401 with a pointer to the sign-in', async () => {
    const res = await app().handle(
      postJson('/mcp', {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'list_projects', arguments: {} },
      })
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toBe(
      `Bearer resource_metadata="${API}/.well-known/oauth-protected-resource"`
    );
  });

  test('no pointer when sign-in is not set up', async () => {
    const res = await app(null).handle(
      postJson('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call' })
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toBeNull();
  });
});

describe('the sign-in flow', () => {
  test('register, authorize, consent, token', async () => {
    const routes = app();

    const registered = await routes.handle(
      postJson('/mcp/oauth/register', {
        client_name: 'Claude',
        redirect_uris: [REDIRECT],
      })
    );
    expect(registered.status).toBe(201);
    const client = (await registered.json()) as { client_id: string };

    const query = new URLSearchParams({
      response_type: 'code',
      client_id: client.client_id,
      redirect_uri: REDIRECT,
      code_challenge: CHALLENGE,
      code_challenge_method: 'S256',
      state: 'abc',
      resource: `${API}/mcp`,
    });
    const authorized = await routes.handle(
      get(`/mcp/oauth/authorize?${query}`)
    );
    expect(authorized.status).toBe(302);
    const consent = new URL(authorized.headers.get('location') ?? '');
    expect(`${consent.origin}${consent.pathname}`).toBe(
      `${DASHBOARD}/oauth/consent`
    );

    // What the dashboard's consent mutation does on "Allow".
    const request = await readAuthorizationRequest(
      SECRET,
      consent.searchParams.get('request') ?? ''
    );
    const back = new URL(
      await issueCode(SECRET, { request, accessToken: 'the-token' })
    );
    const code = back.searchParams.get('code') ?? '';

    const exchange = () =>
      routes.handle(
        new Request(`${API}/mcp/oauth/token`, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            code_verifier: VERIFIER,
            client_id: client.client_id,
            redirect_uri: REDIRECT,
          }).toString(),
        })
      );
    const token = await exchange();
    expect(token.status).toBe(200);
    expect(token.headers.get('cache-control')).toBe('no-store');
    expect(await token.json()).toEqual({
      access_token: 'the-token',
      token_type: 'Bearer',
      scope: 'mcp',
    });

    const replay = await exchange();
    expect(replay.status).toBe(400);
    expect(await replay.json()).toMatchObject({ error: 'invalid_grant' });
  });

  test('a bad registration is a 400 OAuth error', async () => {
    const res = await app().handle(
      postJson('/mcp/oauth/register', { redirect_uris: ['javascript:x'] })
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'invalid_redirect_uri' });
  });

  test('an unknown client sees a page, not a redirect', async () => {
    const res = await app().handle(
      get(
        '/mcp/oauth/authorize?client_id=nope&redirect_uri=https://evil.example.com'
      )
    );
    expect(res.status).toBe(400);
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(await res.text()).toContain('Unknown app');
  });
});
