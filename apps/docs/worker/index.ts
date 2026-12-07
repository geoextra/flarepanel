// Serves the static site and reports AI crawler visits to FlarePanel.
// Typed without @cloudflare/workers-types so the site's own build can check it.
import {
  type CrawlCaptureEnv,
  reportCrawl,
} from '../../../tooling/workers/crawl-capture';

// Section folders have no page of their own; send them to the section's
// first page instead of a 404 (search engines try these from breadcrumbs).
const REDIRECTS: Record<string, string> = {
  '/getting-started': '/getting-started/quickstart',
  '/sdks': '/sdks/script-tag',
  '/integrations': '/integrations/wordpress',
  '/tracking': '/tracking/events',
  '/features': '/features/ai-keys',
};

// The docs are static: scripts, styles and fonts come from this site, plus
// our own tracker from flarepanel.dev, which reports to api.flarepanel.dev.
// The docs theme rebuilds config functions with Function(), so it needs
// 'unsafe-eval'. Images may be remote (badges, screenshots in examples).
const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://flarepanel.dev",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.flarepanel.dev",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; '),
};

// Workers runtime global; declared here because this file is typed without
// @cloudflare/workers-types.
declare class HTMLRewriter {
  on(
    selector: string,
    handlers: {
      element(el: { setAttribute(name: string, value: string): void }): void;
    }
  ): HTMLRewriter;
  transform(response: Response): Response;
}

interface Env extends CrawlCaptureEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    const target = REDIRECTS[url.pathname.replace(/\/+$/, '')];
    if (target) {
      return Response.redirect(new URL(target, url.origin).toString(), 301);
    }
    const assetResponse = await env.ASSETS.fetch(request);
    reportCrawl(request, assetResponse, env, ctx);
    const isHtml = (assetResponse.headers.get('content-type') ?? '').includes(
      'text/html'
    );
    // The theme renders the logo without a size, so its box is unknown until
    // the SVG loads; give it the wordmark's intrinsic size and a real name.
    const body = isHtml
      ? new HTMLRewriter()
          .on('img[data-v-logo-image]', {
            element(el) {
              el.setAttribute('width', '855');
              el.setAttribute('height', '208');
              el.setAttribute('style', 'width:auto');
              el.setAttribute('alt', 'FlarePanel');
            },
          })
          .transform(assetResponse)
      : assetResponse;
    const response = new Response(body.body, body);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      response.headers.set(name, value);
    }
    return response;
  },
};
