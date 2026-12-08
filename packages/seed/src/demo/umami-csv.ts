// Demo history as an Umami CSV export, for the dashboard's Umami import.
// Ingest does not open sessions for back-dated events (more than 15 minutes
// old), so history sent to /track would have events but no visitors,
// sessions or sources. The import builds sessions from the rows, as for a
// real Umami export. Two optional columns carry what Umami's export lacks:
// `event_data` (the event's properties as a JSON object) and `revenue`.

import type { Archetype, JourneyEvent } from '../archetypes/archetype';
import { deterministicUuid } from '../ids';
import type { DemoSession } from './walk';

export const UMAMI_CSV_COLUMNS = [
  'website_id',
  'session_id',
  'visit_id',
  'event_id',
  'distinct_id',
  'created_at',
  'event_type',
  'event_name',
  'hostname',
  'url_path',
  'url_query',
  'page_title',
  'referrer_domain',
  'referrer_path',
  'country',
  'region',
  'city',
  'browser',
  'os',
  'device',
  'event_data',
  'revenue',
] as const;

type Column = (typeof UMAMI_CSV_COLUMNS)[number];

const UMAMI_PAGEVIEW = 1;
const UMAMI_CUSTOM_EVENT = 2;
const NEEDS_QUOTES = /[",\r\n]/;

export function csvField(value: string | number | undefined | null): string {
  if (value === undefined || value === null) {
    return '';
  }
  const text = String(value);
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvHeader(): string {
  return `${UMAMI_CSV_COLUMNS.join(',')}\n`;
}

function eventData(event: JourneyEvent): string {
  const entries = Object.entries(event.properties).filter(
    ([, value]) => value !== undefined && value !== null && value !== ''
  );
  return entries.length > 0 ? JSON.stringify(Object.fromEntries(entries)) : '';
}

/**
 * The CSV lines of one session's events before `until`. `website_id` is a
 * label only: with no project mapping the import puts every row in the
 * project it runs for.
 */
export function sessionCsvLines(
  archetype: Archetype,
  session: DemoSession,
  until: Date
): string[] {
  const hostname = new URL(archetype.origin).host;
  const referrer = session.referrer ? new URL(session.referrer.url) : null;
  const query =
    Object.keys(session.utm).length > 0
      ? `?${new URLSearchParams(session.utm)}`
      : '';
  const lines: string[] = [];
  for (const [index, event] of session.events.entries()) {
    if (event.at.getTime() >= until.getTime()) {
      break;
    }
    const isLanding = index === 0;
    const isView = event.name === 'screen_view';
    const row: Record<Column, string | number | undefined> = {
      website_id: archetype.id,
      session_id: session.id,
      visit_id: session.deviceId,
      event_id: deterministicUuid(`demo/${session.id}/${index}`),
      distinct_id: event.person?.id,
      created_at: event.at.toISOString(),
      event_type: isView ? UMAMI_PAGEVIEW : UMAMI_CUSTOM_EVENT,
      event_name: isView ? '' : event.name,
      hostname: event.path ? hostname : '',
      url_path: event.path,
      url_query: isLanding && event.path ? query : '',
      page_title: event.title,
      referrer_domain: isLanding ? referrer?.host : '',
      referrer_path: isLanding && referrer ? referrer.pathname : '',
      country: session.geo.country,
      region: session.geo.region,
      city: session.geo.city,
      browser: session.device.browser,
      os: session.device.os,
      device: session.device.device,
      event_data: eventData(event),
      revenue: event.revenue,
    };
    lines.push(
      `${UMAMI_CSV_COLUMNS.map((column) => csvField(row[column])).join(',')}\n`
    );
  }
  return lines;
}
