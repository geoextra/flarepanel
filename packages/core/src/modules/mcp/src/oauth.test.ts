import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import {
  authorize,
  deniedRedirect,
  exchangeCode,
  isAllowedRedirectUri,
  issueCode,
  readAuthorizationRequest,
  registerClient,
  resourceMetadata,
  serverMetadata,
  wwwAuthenticate,
} from './oauth';

const SECRET = 'test-secret-for-mcp-oauth';
const ORIGIN = 'https://api.example.com';
const DASHBOARD = 'https://dashboard.example.com';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
// RFC 7636 appendix B.
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const TOKEN = Buffer.from('client-id:client-secret').toString('base64');

afterEach(() => setSystemTime());

async function register(uris = [REDIRECT], name = 'Claude') {
  return registerClient(SECRET, { client_name: name, redirect_uris: uris });
}

function authorizeQuery(clientId: string, extra: Record<string, string> = {}) {
  return {
    response_type: 'code',
    client_id: clientId,
    redirect_uri: REDIRECT,
    code_challenge: CHALLENGE,
    code_challenge_method: 'S256',
    state: 'xyz',
    resource: `${ORIGIN}/mcp`,
    ...extra,
  };
}

async function pendingRequest() {
  const client = await register();
  const outcome = await authorize(SECRET, {
    origin: ORIGIN,
    dashboardUrl: DASHBOARD,
    query: authorizeQuery(client.client_id),
  });
  if (outcome.kind !== 'consent') {
    throw new Error(`expected consent, got ${outcome.kind}`);
  }
  const value = new URL(outcome.location).searchParams.get('request') ?? '';
  return { client, value };
}

async function codeFor() {
  const { client, value } = await pendingRequest();
  const request = await readAuthorizationRequest(SECRET, value);
  const location = await issueCode(SECRET, { request, accessToken: TOKEN });
  const url = new URL(location);
  return { client, url, code: url.searchParams.get('code') ?? '' };
}

function claimer() {
  const used = new Set<string>();
  return async (id: string) => {
    if (used.has(id)) {
      return false;
    }
    used.add(id);
    return true;
  };
}

describe('metadata', () => {
  test('points the resource at this server and its endpoints', () => {
    expect(resourceMetadata(ORIGIN)).toMatchObject({
      resource: `${ORIGIN}/mcp`,
      authorization_servers: [ORIGIN],
    });
    expect(serverMetadata(ORIGIN)).toMatchObject({
      issuer: ORIGIN,
      authorization_endpoint: `${ORIGIN}/mcp/oauth/authorize`,
      token_endpoint: `${ORIGIN}/mcp/oauth/token`,
      registration_endpoint: `${ORIGIN}/mcp/oauth/register`,
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
    });
    expect(wwwAuthenticate(ORIGIN)).toBe(
      `Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource"`
    );
  });
});

describe('redirect URIs', () => {
  test.each([
    ['https://claude.ai/api/mcp/auth_callback', true],
    ['https://chatgpt.com/connector_platform_oauth_redirect', true],
    ['http://localhost:6274/oauth/callback', true],
    ['http://127.0.0.1:33418', true],
    [
      'cursor://anysphere.cursor-retrieval/oauth/user-flarepanel/callback',
      true,
    ],
    ['vscode://vscode.github-authentication/did-authenticate', true],
    ['http://evil.example.com/callback', false],
    ['javascript:alert(1)', false],
    ['data:text/html,hi', false],
    ['file:///etc/passwd', false],
    ['https://claude.ai/cb#fragment', false],
    ['https://user:pass@claude.ai/cb', false],
    ['not a url', false],
  ])('%s -> %p', (uri, allowed) => {
    expect(isAllowedRedirectUri(uri)).toBe(allowed);
  });
});

describe('registration', () => {
  test('returns a signed public client', async () => {
    const client = await register();
    expect(client).toMatchObject({
      client_name: 'Claude',
      redirect_uris: [REDIRECT],
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code'],
    });
    expect(client.client_id.split('.')).toHaveLength(2);
  });

  test('cleans and caps the name', async () => {
    const client = await register([REDIRECT], `  A\u0000pp${'x'.repeat(200)}`);
    expect(client.client_name.startsWith('App')).toBe(true);
    expect(client.client_name.length).toBe(80);
    expect((await register([REDIRECT], '')).client_name).toBe('MCP client');
  });

  test.each([
    [{}],
    [{ redirect_uris: [] }],
    [{ redirect_uris: ['javascript:alert(1)'] }],
    [{ redirect_uris: new Array(11).fill(REDIRECT) }],
    [{ redirect_uris: [REDIRECT], grant_types: ['client_credentials'] }],
  ])('rejects %j', async (body) => {
    await expect(registerClient(SECRET, body)).rejects.toThrow();
  });
});

describe('authorize', () => {
  test('sends the person to the dashboard consent page', async () => {
    const client = await register();
    const outcome = await authorize(SECRET, {
      origin: ORIGIN,
      dashboardUrl: DASHBOARD,
      query: authorizeQuery(client.client_id),
    });
    expect(outcome.kind).toBe('consent');
    if (outcome.kind !== 'consent') {
      return;
    }
    const url = new URL(outcome.location);
    expect(url.origin + url.pathname).toBe(`${DASHBOARD}/oauth/consent`);
    const request = await readAuthorizationRequest(
      SECRET,
      url.searchParams.get('request') ?? ''
    );
    expect(request).toMatchObject({
      n: 'Claude',
      r: REDIRECT,
      s: 'xyz',
      cc: CHALLENGE,
      o: ORIGIN,
    });
  });

  test('an unknown or forged client gets a page, never a redirect', async () => {
    const client = await register();
    const forged = `${client.client_id.split('.')[0]}.AAAA`;
    for (const clientId of ['nope', forged]) {
      const outcome = await authorize(SECRET, {
        origin: ORIGIN,
        dashboardUrl: DASHBOARD,
        query: authorizeQuery(clientId),
      });
      expect(outcome.kind).toBe('page');
    }
  });

  test('a client signed with another secret is unknown', async () => {
    const other = await registerClient('another-secret', {
      redirect_uris: [REDIRECT],
    });
    const outcome = await authorize(SECRET, {
      origin: ORIGIN,
      dashboardUrl: DASHBOARD,
      query: authorizeQuery(other.client_id),
    });
    expect(outcome.kind).toBe('page');
  });

  test('an unregistered redirect gets a page', async () => {
    const client = await register();
    const outcome = await authorize(SECRET, {
      origin: ORIGIN,
      dashboardUrl: DASHBOARD,
      query: authorizeQuery(client.client_id, {
        redirect_uri: 'https://evil.example.com/cb',
      }),
    });
    expect(outcome).toMatchObject({ kind: 'page', status: 400 });
  });

  test('a loopback redirect may use any port', async () => {
    const client = await register(['http://127.0.0.1/callback']);
    const outcome = await authorize(SECRET, {
      origin: ORIGIN,
      dashboardUrl: DASHBOARD,
      query: authorizeQuery(client.client_id, {
        redirect_uri: 'http://127.0.0.1:51234/callback',
      }),
    });
    expect(outcome.kind).toBe('consent');
  });

  test.each([
    [{ code_challenge: '' }, 'invalid_request'],
    [{ code_challenge_method: 'plain' }, 'invalid_request'],
    [{ response_type: 'token' }, 'unsupported_response_type'],
    [{ resource: 'https://other.example.com/mcp' }, 'invalid_target'],
  ])('%j returns %s to the app', async (extra, error) => {
    const client = await register();
    const outcome = await authorize(SECRET, {
      origin: ORIGIN,
      dashboardUrl: DASHBOARD,
      query: authorizeQuery(client.client_id, extra),
    });
    expect(outcome.kind).toBe('redirect');
    if (outcome.kind !== 'redirect') {
      return;
    }
    const url = new URL(outcome.location);
    expect(url.origin + url.pathname).toBe(REDIRECT);
    expect(url.searchParams.get('error')).toBe(error);
    expect(url.searchParams.get('state')).toBe('xyz');
  });

  test('a pending request expires after 10 minutes', async () => {
    setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const { value } = await pendingRequest();
    setSystemTime(new Date('2026-01-01T00:11:00Z'));
    await expect(readAuthorizationRequest(SECRET, value)).rejects.toThrow(
      /expired/
    );
  });

  test('a tampered request is refused', async () => {
    const { value } = await pendingRequest();
    const [body, mac] = value.split('.');
    const changed = `${body?.slice(0, -2)}AA.${mac}`;
    await expect(readAuthorizationRequest(SECRET, changed)).rejects.toThrow();
  });
});

describe('decision', () => {
  test('allow returns a code and the state to the app', async () => {
    const { url } = await codeFor();
    expect(url.origin + url.pathname).toBe(REDIRECT);
    expect(url.searchParams.get('state')).toBe('xyz');
    expect(url.searchParams.get('iss')).toBe(ORIGIN);
    // The token is sealed, not readable in the URL.
    expect(url.searchParams.get('code')).not.toContain(TOKEN);
  });

  test('deny returns access_denied', async () => {
    const { value } = await pendingRequest();
    const request = await readAuthorizationRequest(SECRET, value);
    const url = new URL(deniedRedirect(request));
    expect(url.searchParams.get('error')).toBe('access_denied');
    expect(url.searchParams.get('state')).toBe('xyz');
  });
});

describe('token', () => {
  test('exchanges the code once for the MCP token', async () => {
    const { client, code } = await codeFor();
    const claim = claimer();
    const body = {
      grant_type: 'authorization_code',
      code,
      code_verifier: VERIFIER,
      client_id: client.client_id,
      redirect_uri: REDIRECT,
    };
    expect(await exchangeCode(SECRET, body, claim)).toEqual({
      access_token: TOKEN,
      token_type: 'Bearer',
      scope: 'mcp',
    });
    await expect(exchangeCode(SECRET, body, claim)).rejects.toMatchObject({
      code: 'invalid_grant',
    });
  });

  test.each([
    ['a wrong verifier', { code_verifier: 'x'.repeat(43) }],
    ['another client', { client_id: 'someone-else' }],
    ['another redirect', { redirect_uri: 'https://claude.ai/other' }],
    ['a garbled code', { code: 'abc.def' }],
  ])('refuses %s', async (_label, override) => {
    const { client, code } = await codeFor();
    const body = {
      grant_type: 'authorization_code',
      code,
      code_verifier: VERIFIER,
      client_id: client.client_id,
      redirect_uri: REDIRECT,
      ...override,
    };
    await expect(exchangeCode(SECRET, body, claimer())).rejects.toMatchObject({
      code: 'invalid_grant',
    });
  });

  test('refuses an expired code', async () => {
    setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const { code } = await codeFor();
    setSystemTime(new Date('2026-01-01T00:01:01Z'));
    await expect(
      exchangeCode(
        SECRET,
        { grant_type: 'authorization_code', code, code_verifier: VERIFIER },
        claimer()
      )
    ).rejects.toMatchObject({ code: 'invalid_grant' });
  });

  test('refuses other grants and a missing verifier', async () => {
    await expect(
      exchangeCode(SECRET, { grant_type: 'client_credentials' }, claimer())
    ).rejects.toMatchObject({ code: 'unsupported_grant_type' });
    const { code } = await codeFor();
    await expect(
      exchangeCode(
        SECRET,
        { grant_type: 'authorization_code', code },
        claimer()
      )
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });
});
