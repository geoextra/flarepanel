// MCP's stateless POST transport, mounted at `/mcp`.
//
// Rate limits: every wrong secret costs one password-hash verify (`src/auth.ts`
// caches only a *correct* secret, for 5 minutes). `http/rate-limit.ts` limits
// /mcp per token client id (60/min) and per IP (3000/min) on every build. On
// Workers an edge cap (`MCP_LIMITER`, apps/worker/src/rate-limits.ts) also
// refuses floods per IP before the app boots.
//
// The JSON-RPC body comes off the CONTEXT, not from `request.json`: Elysia has
// already consumed the stream by the time the handler runs, and reading it
// twice throws "Body already used" (caught by the auth contracts).

import { defineRoutes } from '../../http/define';
import {
  authorize,
  exchangeCode,
  OAUTH_PATHS,
  OAuthError,
  publicOrigin,
  registerClient,
  resourceMetadata,
  serverMetadata,
  wwwAuthenticate,
} from './src/oauth';

const METHOD_NOT_ALLOWED = 405;
const JSONRPC_METHOD_NOT_FOUND = -32_601;

/**
 * A stateless MCP server speaks POST only. Without these the other methods
 * fell through to the framework's 404, which tells a client the endpoint does
 * not exist rather than that it used the wrong method. The MCP spec asks for
 * 405 with an `Allow` header.
 */
const methodNotAllowedBody = {
  jsonrpc: '2.0',
  error: { code: JSONRPC_METHOD_NOT_FOUND, message: 'Method Not Allowed' },
  id: null,
};

const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const BAD_REQUEST = 400;
const FOUND = 302;
const CODE_CLAIM_PREFIX = 'mcp-oauth:code:';

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ] as string
  );

/** Shown when the app itself is unknown, so there is nowhere safe to return. */
function errorPage(title: string, message: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)} · FlarePanel</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#111}h1{font-size:1.25rem}p{color:#555}@media(prefers-color-scheme:dark){body{background:#0b0b0c;color:#eee}p{color:#aaa}}</style></head><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></body></html>`;
}

function oauthError(err: unknown) {
  if (err instanceof OAuthError) {
    return { error: err.code, error_description: err.message };
  }
  throw err;
}

export const mcpRoutes = defineRoutes((app, deps) =>
  app
    // OAuth sign-in (src/oauth.ts). Without AUTH_SECRET there is nothing to
    // sign with, so the endpoints 404 and /mcp keeps asking for a token.
    .get(OAUTH_PATHS.resourceMetadata, ({ request, set }) => {
      if (!deps.config.auth.secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      return resourceMetadata(publicOrigin(request));
    })
    .get(`${OAUTH_PATHS.resourceMetadata}/mcp`, ({ request, set }) => {
      if (!deps.config.auth.secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      return resourceMetadata(publicOrigin(request));
    })
    .get(OAUTH_PATHS.serverMetadata, ({ request, set }) => {
      if (!deps.config.auth.secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      return serverMetadata(publicOrigin(request));
    })
    .post(OAUTH_PATHS.register, async ({ body, set }) => {
      const secret = deps.config.auth.secret;
      if (!secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      set.headers['cache-control'] = 'no-store';
      try {
        const client = await registerClient(secret, body);
        set.status = 201;
        return client;
      } catch (err) {
        set.status = BAD_REQUEST;
        return oauthError(err);
      }
    })
    .get(OAUTH_PATHS.authorize, async ({ query, request, set }) => {
      const secret = deps.config.auth.secret;
      if (!secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      const outcome = await authorize(secret, {
        origin: publicOrigin(request),
        dashboardUrl: deps.config.dashboardUrl,
        query: query as Record<string, unknown>,
      });
      set.headers['cache-control'] = 'no-store';
      if (outcome.kind === 'page') {
        set.status = outcome.status;
        set.headers['content-type'] = 'text/html; charset=utf-8';
        return errorPage(outcome.title, outcome.message);
      }
      set.status = FOUND;
      set.headers.location = outcome.location;
      return '';
    })
    .post(OAUTH_PATHS.token, async ({ body, ctx, set }) => {
      const secret = deps.config.auth.secret;
      if (!secret) {
        set.status = NOT_FOUND;
        return { error: 'not_found' };
      }
      set.headers['cache-control'] = 'no-store';
      try {
        return await exchangeCode(
          secret,
          (body && typeof body === 'object' ? body : {}) as Record<
            string,
            unknown
          >,
          (id, ttlMs) =>
            ctx.stores.coordination.setIfAbsent(
              `${CODE_CLAIM_PREFIX}${id}`,
              '1',
              ttlMs
            )
        );
      } catch (err) {
        set.status = BAD_REQUEST;
        return oauthError(err);
      }
    })
    .get('/mcp', ({ set }) => {
      set.status = METHOD_NOT_ALLOWED;
      set.headers.allow = 'POST';
      return methodNotAllowedBody;
    })
    .delete('/mcp', ({ set }) => {
      set.status = METHOD_NOT_ALLOWED;
      set.headers.allow = 'POST';
      return methodNotAllowedBody;
    })
    .post('/mcp', async ({ body, ctx, query, request, set }) => {
      const token = ctx.services.mcp.extractToken(
        query as Record<string, string>,
        request.headers.get('authorization') ?? undefined
      );

      const { status, body: responseBody } =
        await ctx.services.mcp.handleStatelessMcpRequest(token, body);
      set.status = status;
      if (status === UNAUTHORIZED && deps.config.auth.secret) {
        // Points OAuth-capable clients at the sign-in (RFC 9728 §5.1).
        set.headers['www-authenticate'] = wwwAuthenticate(
          publicOrigin(request)
        );
      }
      return responseBody;
    })
);
