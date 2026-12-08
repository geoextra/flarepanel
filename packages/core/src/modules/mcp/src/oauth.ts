// OAuth 2.1 sign-in for the MCP server, so hosted AI apps (Claude, ChatGPT,
// Cursor, VS Code) connect with a browser consent instead of a pasted token.
//
// Nothing is stored for it. The pieces are signed or sealed with the auth
// secret (AUTH_SECRET / COOKIE_SECRET):
// - client_id (dynamic registration, RFC 7591): the app's name and redirect
//   URIs, HMAC-signed. Any app may register; the consent page names it.
// - the authorization request: client, redirect URI, state and PKCE challenge,
//   HMAC-signed with a 10 minute expiry, carried to the dashboard's consent
//   page and back.
// - the authorization code: AES-GCM sealed, 60 seconds, single use (its id is
//   claimed in the coordination store), bound to the PKCE challenge, client and
//   redirect URI. It carries the access token.
// The access token is an ordinary MCP token, base64(clientId:secret), of a read
// or root API client created on consent. It does not expire; deleting that
// client on the Clients page revokes it.

export const OAUTH_PATHS = {
  register: '/mcp/oauth/register',
  authorize: '/mcp/oauth/authorize',
  token: '/mcp/oauth/token',
  resourceMetadata: '/.well-known/oauth-protected-resource',
  serverMetadata: '/.well-known/oauth-authorization-server',
} as const;

export const CONSENT_PATH = '/oauth/consent';

const REQUEST_TTL_MS = 10 * 60 * 1000;
const CODE_TTL_MS = 60 * 1000;
const MAX_REDIRECT_URIS = 10;
const MAX_URI_LENGTH = 2000;
const MAX_NAME_LENGTH = 80;
const MAX_STATE_LENGTH = 1000;
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const FORBIDDEN_SCHEMES = new Set([
  'javascript:',
  'data:',
  'file:',
  'vbscript:',
  'blob:',
  'about:',
  'ftp:',
  'ws:',
  'wss:',
]);
const PKCE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
const PKCE_VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;

export class OAuthError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'OAuthError';
  }
}

// ---------------------------------------------------------------- encoding

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) {
    throw new OAuthError('invalid_request', 'Malformed value');
  }
  const padded = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function sha256(text: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(
    await crypto.subtle.digest('SHA-256', encoder.encode(text))
  );
}

// ------------------------------------------------------------ sign / seal

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    await sha256(`mcp-oauth:hmac:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function aesKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    await sha256(`mcp-oauth:aes:${secret}`),
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

/** `<purpose-bound payload>.<mac>`, both base64url. */
async function sign(
  secret: string,
  purpose: string,
  payload: unknown
): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const mac = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(secret),
    encoder.encode(`${purpose}.${body}`)
  );
  return `${body}.${toBase64Url(new Uint8Array(mac))}`;
}

async function verify<T>(
  secret: string,
  purpose: string,
  value: string,
  error: OAuthError
): Promise<T> {
  const [body, mac, extra] = value.split('.');
  if (!(body && mac) || extra !== undefined) {
    throw error;
  }
  let ok = false;
  try {
    ok = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      fromBase64Url(mac),
      encoder.encode(`${purpose}.${body}`)
    );
  } catch {
    throw error;
  }
  if (!ok) {
    throw error;
  }
  return JSON.parse(decoder.decode(fromBase64Url(body))) as T;
}

async function seal(secret: string, payload: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await aesKey(secret),
    encoder.encode(JSON.stringify(payload))
  );
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(sealed))}`;
}

async function unseal<T>(
  secret: string,
  value: string,
  error: OAuthError
): Promise<T> {
  const [iv, body, extra] = value.split('.');
  if (!(iv && body) || extra !== undefined) {
    throw error;
  }
  try {
    const opened = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64Url(iv) },
      await aesKey(secret),
      fromBase64Url(body)
    );
    return JSON.parse(decoder.decode(opened)) as T;
  } catch {
    throw error;
  }
}

// ------------------------------------------------------------ metadata

/** RFC 9728. The MCP endpoint is the protected resource. */
export function resourceMetadata(origin: string) {
  return {
    resource: `${origin}/mcp`,
    authorization_servers: [origin],
    bearer_methods_supported: ['header'],
    resource_name: 'FlarePanel MCP',
    resource_documentation: 'https://docs.flarepanel.dev/features/mcp',
  };
}

/** RFC 8414. */
export function serverMetadata(origin: string) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}${OAUTH_PATHS.authorize}`,
    token_endpoint: `${origin}${OAUTH_PATHS.token}`,
    registration_endpoint: `${origin}${OAUTH_PATHS.register}`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mcp'],
    service_documentation: 'https://docs.flarepanel.dev/features/mcp',
  };
}

/** The `WWW-Authenticate` value a 401 from /mcp carries (RFC 9728 §5.1). */
export function wwwAuthenticate(origin: string): string {
  return `Bearer resource_metadata="${origin}${OAUTH_PATHS.resourceMetadata}"`;
}

// ------------------------------------------------------------ registration

interface ClientClaims {
  /** App name, as the app gave it. */
  n: string;
  /** Registered redirect URIs. */
  r: string[];
}

/** Https anywhere, http on loopback only, or an app's own scheme (cursor://). */
export function isAllowedRedirectUri(uri: string): boolean {
  if (uri.length > MAX_URI_LENGTH) {
    return false;
  }
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.hash || url.username || url.password) {
    return false;
  }
  if (url.protocol === 'https:') {
    return Boolean(url.hostname);
  }
  if (url.protocol === 'http:') {
    return LOOPBACK_HOSTS.has(url.hostname);
  }
  return (
    !FORBIDDEN_SCHEMES.has(url.protocol) &&
    /^[a-z][a-z0-9+.-]*:$/.test(url.protocol)
  );
}

function cleanName(value: unknown): string {
  const name =
    typeof value === 'string'
      ? Array.from(value)
          .filter((char) => {
            const code = char.charCodeAt(0);
            return code > 0x1f && code !== 0x7f;
          })
          .join('')
          .trim()
      : '';
  return (name || 'MCP client').slice(0, MAX_NAME_LENGTH);
}

export interface RegisteredClient {
  client_id: string;
  client_id_issued_at: number;
  client_name: string;
  redirect_uris: string[];
  grant_types: ['authorization_code'];
  response_types: ['code'];
  token_endpoint_auth_method: 'none';
}

export async function registerClient(
  secret: string,
  body: unknown
): Promise<RegisteredClient> {
  const input = (body && typeof body === 'object' ? body : {}) as {
    client_name?: unknown;
    redirect_uris?: unknown;
    grant_types?: unknown;
  };
  const uris = input.redirect_uris;
  if (
    !Array.isArray(uris) ||
    uris.length === 0 ||
    uris.length > MAX_REDIRECT_URIS ||
    !uris.every((uri) => typeof uri === 'string')
  ) {
    throw new OAuthError(
      'invalid_redirect_uri',
      'redirect_uris must list 1 to 10 URIs'
    );
  }
  const bad = (uris as string[]).find((uri) => !isAllowedRedirectUri(uri));
  if (bad !== undefined) {
    throw new OAuthError(
      'invalid_redirect_uri',
      'Redirect URIs must be https, http on localhost, or an app scheme'
    );
  }
  const grantTypes = input.grant_types;
  if (Array.isArray(grantTypes) && !grantTypes.includes('authorization_code')) {
    throw new OAuthError(
      'invalid_client_metadata',
      'Only the authorization_code grant is supported'
    );
  }
  const claims: ClientClaims = {
    n: cleanName(input.client_name),
    r: uris as string[],
  };
  return {
    client_id: await sign(secret, 'client', claims),
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: claims.n,
    redirect_uris: claims.r,
    grant_types: ['authorization_code'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
  };
}

async function readClient(
  secret: string,
  clientId: unknown
): Promise<ClientClaims> {
  const error = new OAuthError('invalid_client', 'Unknown client_id');
  if (typeof clientId !== 'string' || clientId.length > 30_000) {
    throw error;
  }
  const claims = await verify<ClientClaims>(secret, 'client', clientId, error);
  if (typeof claims.n !== 'string' || !Array.isArray(claims.r)) {
    throw error;
  }
  return claims;
}

/**
 * Exact match, except that a loopback redirect may use any port (RFC 8252
 * §7.3): native apps pick a free port at sign-in time.
 */
function matchesRegistered(registered: string[], uri: string): boolean {
  if (registered.includes(uri)) {
    return true;
  }
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' || !LOOPBACK_HOSTS.has(url.hostname)) {
    return false;
  }
  return registered.some((entry) => {
    try {
      const candidate = new URL(entry);
      candidate.port = url.port;
      return candidate.href === url.href;
    } catch {
      return false;
    }
  });
}

// ------------------------------------------------------------ authorize

export interface AuthorizationRequest {
  /** client_id as sent. */
  c: string;
  /** App name. */
  n: string;
  /** redirect_uri. */
  r: string;
  /** state, when sent. */
  s?: string;
  /** PKCE S256 challenge. */
  cc: string;
  /** The API origin (issuer) the request came through. */
  o: string;
  /** Expiry, epoch ms. */
  exp: number;
}

/** A redirect the app understands, or a page for the person (bad client). */
export type AuthorizeOutcome =
  | { kind: 'consent'; location: string }
  | { kind: 'redirect'; location: string }
  | { kind: 'page'; status: number; title: string; message: string };

export function redirectWith(
  redirectUri: string,
  params: Record<string, string | undefined>
): string {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

export async function authorize(
  secret: string,
  {
    origin,
    dashboardUrl,
    query,
  }: { origin: string; dashboardUrl: string; query: Record<string, unknown> }
): Promise<AuthorizeOutcome> {
  const str = (key: string) =>
    typeof query[key] === 'string' ? (query[key] as string) : undefined;

  let client: ClientClaims;
  try {
    client = await readClient(secret, str('client_id'));
  } catch {
    return {
      kind: 'page',
      status: 400,
      title: 'Unknown app',
      message:
        'This sign-in link names an app FlarePanel does not know. Start the connection again from the app.',
    };
  }
  const redirectUri =
    str('redirect_uri') ?? (client.r.length === 1 ? client.r[0] : undefined);
  if (!(redirectUri && matchesRegistered(client.r, redirectUri))) {
    return {
      kind: 'page',
      status: 400,
      title: 'Wrong return address',
      message:
        'The app asked to return to an address it did not register. Start the connection again from the app.',
    };
  }

  const state = str('state');
  const fail = (error: string, description: string): AuthorizeOutcome => ({
    kind: 'redirect',
    location: redirectWith(redirectUri, {
      error,
      error_description: description,
      state,
      iss: origin,
    }),
  });

  if (str('response_type') !== 'code') {
    return fail('unsupported_response_type', 'Only response_type=code');
  }
  const challenge = str('code_challenge');
  if (!(challenge && PKCE_CHALLENGE.test(challenge))) {
    return fail('invalid_request', 'A PKCE code_challenge is required');
  }
  if ((str('code_challenge_method') ?? 'plain') !== 'S256') {
    return fail('invalid_request', 'code_challenge_method must be S256');
  }
  if (state !== undefined && state.length > MAX_STATE_LENGTH) {
    return fail('invalid_request', 'state is too long');
  }
  const resource = str('resource');
  if (resource !== undefined && !isOurResource(origin, resource)) {
    return fail('invalid_target', 'Unknown resource');
  }
  if (!dashboardUrl) {
    return fail('server_error', 'Sign-in is not available on this server');
  }

  const request: AuthorizationRequest = {
    c: str('client_id') as string,
    n: client.n,
    r: redirectUri,
    s: state,
    cc: challenge,
    o: origin,
    exp: Date.now() + REQUEST_TTL_MS,
  };
  const consent = new URL(CONSENT_PATH, dashboardUrl);
  consent.searchParams.set('request', await sign(secret, 'request', request));
  return { kind: 'consent', location: consent.toString() };
}

function isOurResource(origin: string, resource: string): boolean {
  const trimmed = resource.replace(/\/+$/, '');
  return trimmed === origin || trimmed === `${origin}/mcp`;
}

/** The consent page's view of a pending request. */
export async function readAuthorizationRequest(
  secret: string,
  value: string
): Promise<AuthorizationRequest> {
  const error = new OAuthError(
    'invalid_request',
    'This sign-in request is invalid or has expired. Start again from the app.'
  );
  const request = await verify<AuthorizationRequest>(
    secret,
    'request',
    value,
    error
  );
  if (typeof request.exp !== 'number' || request.exp < Date.now()) {
    throw error;
  }
  return request;
}

/** Where the browser goes after the person decides. */
export async function issueCode(
  secret: string,
  {
    request,
    accessToken,
  }: { request: AuthorizationRequest; accessToken: string }
): Promise<string> {
  const code = await seal(secret, {
    t: accessToken,
    c: toBase64Url(await sha256(request.c)),
    r: request.r,
    cc: request.cc,
    j: crypto.randomUUID(),
    exp: Date.now() + CODE_TTL_MS,
  } satisfies CodeClaims);
  return redirectWith(request.r, { code, state: request.s, iss: request.o });
}

export function deniedRedirect(request: AuthorizationRequest): string {
  return redirectWith(request.r, {
    error: 'access_denied',
    error_description: 'The request was declined',
    state: request.s,
    iss: request.o,
  });
}

// ------------------------------------------------------------ token

interface CodeClaims {
  /** The MCP token. */
  t: string;
  /** sha256(client_id). */
  c: string;
  r: string;
  cc: string;
  /** Single-use id. */
  j: string;
  exp: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: 'Bearer';
  scope: string;
}

/**
 * The authorization_code grant. `claimOnce` returns false when the code's id
 * was already used, so a replayed code fails.
 */
export async function exchangeCode(
  secret: string,
  body: Record<string, unknown>,
  claimOnce: (id: string, ttlMs: number) => Promise<boolean>
): Promise<TokenResponse> {
  const str = (key: string) =>
    typeof body[key] === 'string' ? (body[key] as string) : undefined;

  if (str('grant_type') !== 'authorization_code') {
    throw new OAuthError(
      'unsupported_grant_type',
      'Only grant_type=authorization_code'
    );
  }
  const invalid = new OAuthError(
    'invalid_grant',
    'The code is invalid, expired or already used'
  );
  const code = str('code');
  const verifier = str('code_verifier');
  if (!code || code.length > 20_000) {
    throw invalid;
  }
  if (!(verifier && PKCE_VERIFIER.test(verifier))) {
    throw new OAuthError(
      'invalid_request',
      'A valid code_verifier is required'
    );
  }
  const claims = await unseal<CodeClaims>(secret, code, invalid);
  if (typeof claims.exp !== 'number' || claims.exp < Date.now()) {
    throw invalid;
  }
  if (toBase64Url(await sha256(verifier)) !== claims.cc) {
    throw invalid;
  }
  const clientId = str('client_id');
  if (
    clientId !== undefined &&
    toBase64Url(await sha256(clientId)) !== claims.c
  ) {
    throw invalid;
  }
  const redirectUri = str('redirect_uri');
  if (redirectUri !== undefined && redirectUri !== claims.r) {
    throw invalid;
  }
  if (!(await claimOnce(claims.j, CODE_TTL_MS * 2))) {
    throw invalid;
  }
  return { access_token: claims.t, token_type: 'Bearer', scope: 'mcp' };
}

/** The public origin of this API, as the caller reached it. */
export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  if (
    url.protocol === 'http:' &&
    request.headers.get('x-forwarded-proto') === 'https'
  ) {
    url.protocol = 'https:';
  }
  return url.origin;
}
