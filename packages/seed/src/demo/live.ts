// The demo's live traffic: a session's events in one time window as the
// requests a browser SDK would have sent to /track, and a paced sender.
// Uses only `fetch` and timers, so it runs in Bun and on Workers.

import type { Archetype, JourneyEvent } from '../archetypes/archetype';
import type { Person } from '../model';
import type { DemoSession } from './walk';

export interface TrackRequest {
  at: Date;
  userAgent: string;
  body: Record<string, unknown>;
}

function identifyBody(person: Person): Record<string, unknown> {
  // Empty strings fail validation (`avatar` must be a URL); send only what is set.
  const optional = Object.fromEntries(
    Object.entries({
      firstName: person.firstName,
      lastName: person.lastName,
      email: person.email,
      avatar: person.avatar,
    }).filter(([, value]) => value !== '')
  );
  return {
    type: 'identify',
    payload: {
      profileId: person.id,
      ...optional,
      properties: person.properties,
    },
  };
}

function trackBody(
  archetype: Archetype,
  session: DemoSession,
  event: JourneyEvent,
  index: number,
  person: Person | null
): Record<string, unknown> {
  const isLanding = index === 0;
  const query =
    isLanding && Object.keys(session.utm).length > 0
      ? `?${new URLSearchParams(session.utm)}`
      : '';
  const properties: Record<string, unknown> = {
    ...event.properties,
    __path: event.path ? `${archetype.origin}${event.path}${query}` : undefined,
    __title: event.title || undefined,
    // The visit's attributes, which a browser would carry implicitly:
    // the time it happened, the device it came from and its address
    // (located through the API's GeoIP tables).
    __timestamp: event.at.toISOString(),
    __deviceId: session.deviceId,
    __ip: session.geo.ip,
  };
  if (isLanding && session.referrer) {
    properties.__referrer = session.referrer.url;
  }
  if (event.revenue !== undefined) {
    properties.__revenue = event.revenue;
  }
  return {
    type: 'track',
    payload: {
      name: event.name,
      properties,
      ...(person ? { profileId: person.id } : {}),
    },
  };
}

/**
 * The requests for a session's events in [from, until), in time order. An
 * identify goes before the first event of a visit that is already signed in
 * and before the event where someone signs in, as an SDK would send it.
 */
export function sessionRequests(
  archetype: Archetype,
  session: DemoSession,
  from: Date,
  until: Date
): TrackRequest[] {
  const requests: TrackRequest[] = [];
  let person = session.personAtStart;
  for (const [index, event] of session.events.entries()) {
    const previous = person;
    if (event.person && event.person !== person) {
      person = event.person;
    }
    const at = event.at.getTime();
    if (at < from.getTime()) {
      continue;
    }
    if (at >= until.getTime()) {
      break;
    }
    const signsIn = person !== null && (index === 0 || person !== previous);
    if (signsIn && person) {
      requests.push({
        at: event.at,
        userAgent: session.userAgent,
        body: identifyBody(person),
      });
    }
    requests.push({
      at: event.at,
      userAgent: session.userAgent,
      body: trackBody(archetype, session, event, index, person),
    });
  }
  return requests;
}

export interface SendOptions {
  apiUrl: string;
  clientId: string;
  clientSecret: string;
  sdk: { name: string; version: string };
  /** Requests per second; the API's edge limit is 600 a minute per address. */
  perSecond: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export interface SendResult {
  sent: number;
  ok: number;
  failed: number;
  /** Count per HTTP status (0 for a network error). */
  statuses: Record<string, number>;
  /** The last network error, if any. */
  error?: string;
}

const RATE_LIMITED = 429;
const RETRY_AFTER_MS = 5000;
const MS_PER_SECOND = 1000;

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Sends one at a time at `perSecond`; a 429 waits and retries once. */
export async function sendTrackRequests(
  requests: readonly TrackRequest[],
  options: SendOptions
): Promise<SendResult> {
  const doFetch = options.fetch ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const gapMs = MS_PER_SECOND / Math.max(options.perSecond, 0.1);
  const url = `${options.apiUrl.replace(/\/$/, '')}/track`;
  const result: SendResult = { sent: 0, ok: 0, failed: 0, statuses: {} };

  const post = async (request: TrackRequest): Promise<number> => {
    try {
      const response = await doFetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'openpanel-client-id': options.clientId,
          'openpanel-client-secret': options.clientSecret,
          'openpanel-sdk-name': options.sdk.name,
          'openpanel-sdk-version': options.sdk.version,
          'user-agent': request.userAgent,
        },
        body: JSON.stringify(request.body),
      });
      await response.body?.cancel();
      return response.status;
    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      return 0;
    }
  };

  for (const [index, request] of requests.entries()) {
    if (index > 0) {
      await sleep(gapMs);
    }
    let status = await post(request);
    if (status === RATE_LIMITED) {
      await sleep(RETRY_AFTER_MS);
      status = await post(request);
    }
    result.sent += 1;
    result.statuses[status] = (result.statuses[status] ?? 0) + 1;
    if (status >= 200 && status < 300) {
      result.ok += 1;
    } else {
      result.failed += 1;
    }
  }
  return result;
}
