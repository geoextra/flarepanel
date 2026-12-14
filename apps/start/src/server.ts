// Dashboard server entry: TanStack Start's default handler, plus an HTTPS
// redirect and security headers on every rendered page (see
// https-redirect.ts and security-headers.ts).
import {
  createStartHandler,
  defaultStreamHandler,
  handleStartError,
} from '@tanstack/react-start/server';
import { createServerEntry } from '@tanstack/react-start/server-entry';
import { httpsRedirect } from './https-redirect';
import { withSecurityHeaders } from './security-headers';

const startFetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  async fetch(request, opts) {
    const insecure = httpsRedirect(request);
    if (insecure) {
      return insecure;
    }
    // `startFetch` rethrows what a request threw: caught here, so that the
    // error response gets the security headers too.
    let response: Response;
    try {
      response = await startFetch(request, opts);
    } catch (error) {
      console.error(error);
      response = handleStartError(error);
    }
    return withSecurityHeaders(request, response);
  },
});
