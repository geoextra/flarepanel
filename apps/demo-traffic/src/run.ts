// One run of the demo traffic: rebuild the deterministic Acme world from
// DEMO_START and send the events of the 10 minutes before the run's slot to
// /track, continuing the history `bun run demo:backfill` wrote up to
// DEMO_LIVE_FROM.

import {
  DEMO_PROJECTS,
  DEMO_SEED,
  type DemoProject,
  parseDemoDate,
} from '@flarepanel/seed/src/demo/config';
import {
  type SendOptions,
  type SendResult,
  sendTrackRequests,
  sessionRequests,
  type TrackRequest,
} from '@flarepanel/seed/src/demo/live';
import { walkDemo } from '@flarepanel/seed/src/demo/walk';

export interface Env {
  API_URL: string;
  DEMO_START: string;
  DEMO_LIVE_FROM: string;
  SHOP_CLIENT_ID?: string;
  SHOP_CLIENT_SECRET?: string;
  SAAS_CLIENT_ID?: string;
  SAAS_CLIENT_SECRET?: string;
}

export const WINDOW_MS = 10 * 60 * 1000;
/** Half the API's edge limit (600 requests a minute per address). */
const REQUESTS_PER_SECOND = 5;
/** No visit lasts this long, so earlier sessions cannot reach the window. */
const LONGEST_SESSION_MS = 6 * 60 * 60 * 1000;

export interface TimeWindow {
  from: Date;
  until: Date;
}

/**
 * The 10 minutes before the run's slot, never before DEMO_LIVE_FROM. Slots
 * are aligned to the clock, so consecutive runs tile time without gaps or
 * overlap even when one starts late.
 */
export function windowFor(
  scheduledTime: number,
  liveFrom: Date
): TimeWindow | null {
  const until = Math.floor(scheduledTime / WINDOW_MS) * WINDOW_MS;
  const from = Math.max(until - WINDOW_MS, liveFrom.getTime());
  return from < until ? { from: new Date(from), until: new Date(until) } : null;
}

function credentials(
  env: Env,
  project: DemoProject
): { clientId: string; clientSecret: string } | null {
  const prefix = project.key.toUpperCase() as 'SHOP' | 'SAAS';
  const clientId = env[`${prefix}_CLIENT_ID`];
  const clientSecret = env[`${prefix}_CLIENT_SECRET`];
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** The project's requests for the window, in time order. */
export function projectRequests(
  project: DemoProject,
  start: Date,
  window: TimeWindow
): TrackRequest[] {
  const requests: TrackRequest[] = [];
  const earliest = window.from.getTime() - LONGEST_SESSION_MS;
  walkDemo(
    {
      seed: DEMO_SEED,
      archetype: project.archetype,
      sessionsPerDay: project.sessionsPerDay,
      start,
      until: window.until,
    },
    (session) => {
      if (session.start.getTime() < earliest) {
        return;
      }
      requests.push(
        ...sessionRequests(
          project.archetype,
          session,
          window.from,
          window.until
        )
      );
    }
  );
  return requests.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export interface ProjectRun {
  project: string;
  skipped?: string;
  requests?: number;
  result?: SendResult;
}

export async function runDemoTraffic(
  env: Env,
  scheduledTime: number,
  options: Pick<SendOptions, 'fetch' | 'sleep'> = {}
): Promise<{ window: TimeWindow | null; projects: ProjectRun[] }> {
  if (!(env.DEMO_START && env.DEMO_LIVE_FROM)) {
    return { window: null, projects: [] };
  }
  const start = parseDemoDate(env.DEMO_START, 'DEMO_START');
  const window = windowFor(
    scheduledTime,
    parseDemoDate(env.DEMO_LIVE_FROM, 'DEMO_LIVE_FROM')
  );
  if (!window) {
    return { window: null, projects: [] };
  }
  const projects: ProjectRun[] = [];
  for (const project of DEMO_PROJECTS) {
    const credential = credentials(env, project);
    if (!credential) {
      projects.push({ project: project.key, skipped: 'no client secrets' });
      continue;
    }
    const requests = projectRequests(project, start, window);
    const result = await sendTrackRequests(requests, {
      apiUrl: env.API_URL,
      ...credential,
      sdk: project.archetype.sdk,
      perSecond: REQUESTS_PER_SECOND,
      ...options,
    });
    projects.push({
      project: project.key,
      requests: requests.length,
      result,
    });
  }
  return { window, projects };
}
