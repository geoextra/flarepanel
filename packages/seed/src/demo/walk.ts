// The public demo's traffic: the seed's archetypes walked day by day from a
// fixed start, so the history the backfill writes and the events the
// demo-traffic Worker sends later are one continuous, deterministic world.
// The same (seed, start, sessionsPerDay) always yields the same sessions, so a
// stateless Worker can rebuild the world on every run and send only the
// events that fall in its window.

import {
  type Archetype,
  Journey,
  type JourneyEvent,
} from '../archetypes/archetype';
import { CAMPAIGNS } from '../data/referrers';
import { sessionStarts, utmFor } from '../generator';
import type { Geo, ParsedDevice, Person, Referrer } from '../model';
import { Rng } from '../rng';
import { TrafficModel } from '../traffic';
import { World } from '../world';

const MS_PER_DAY = 86_400_000;
/**
 * The walk restarts from a later day every ROLL_DAYS, keeping at least
 * KEEP_DAYS of history behind it, so a run never walks more than about
 * KEEP_DAYS + ROLL_DAYS days. A restart forgets who visited before it: for a
 * few weeks after one, returning visitors are partly new people.
 */
export const DEMO_ROLL_DAYS = 182;
export const DEMO_KEEP_DAYS = 91;
const NO_LIMIT = new Date(Date.UTC(9999, 0, 1));

export interface DemoWalkOptions {
  /** Any string; part of every random stream. */
  seed: string;
  archetype: Archetype;
  /** Mean sessions per day before weekday and hourly shape. */
  sessionsPerDay: number;
  /** The first day of the demo's history (UTC midnight). */
  start: Date;
  /** Sessions starting at or after this are not generated. */
  until: Date;
}

/** One visit, with what a browser would send alongside its events. */
export interface DemoSession {
  id: string;
  start: Date;
  /** The anonymous device id for this visitor and UTC day. */
  deviceId: string;
  userAgent: string;
  device: ParsedDevice;
  geo: Geo;
  /** Who is identified at the first event; null when the visit starts anonymous. */
  personAtStart: Person | null;
  referrer: Referrer | null;
  utm: Record<string, string>;
  /** In time order. AI events are left out: the demo shows product analytics. */
  events: JourneyEvent[];
}

export function utcMidnight(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

/** The day the walk starts from for a run that ends at `until`. */
export function walkStartFor(start: Date, until: Date): Date {
  const first = utcMidnight(start);
  const days = Math.floor(
    (utcMidnight(until).getTime() - first.getTime()) / MS_PER_DAY
  );
  const rolls = Math.max(
    0,
    Math.floor((days - DEMO_KEEP_DAYS) / DEMO_ROLL_DAYS)
  );
  return new Date(first.getTime() + rolls * DEMO_ROLL_DAYS * MS_PER_DAY);
}

/**
 * Calls `onSession` for every session that starts in [walk start, until), in
 * start order. The archetype's growth trend is turned off: the demo runs for
 * months and should not grow without bound.
 */
export function walkDemo(
  options: DemoWalkOptions,
  onSession: (session: DemoSession) => void
): { sessions: number } {
  const archetype: Archetype = {
    ...options.archetype,
    shape: { ...options.archetype.shape, trendPerWeek: 0 },
  };
  if (archetype.deviceClass !== 'web') {
    throw new Error(
      `The demo sends browser events; "${archetype.id}" is a native app.`
    );
  }
  const from = walkStartFor(options.start, options.until);
  const model = new TrafficModel(archetype.id, archetype.shape, {
    seed: options.seed,
    variance: 1,
    now: from,
  });
  const world = new World(archetype, archetype.id, from, () => undefined);
  const untilMs = options.until.getTime();
  let sessions = 0;

  for (
    let day = from;
    day.getTime() < untilMs;
    day = new Date(day.getTime() + MS_PER_DAY)
  ) {
    const rng = new Rng(
      `demo/${options.seed}/${archetype.id}/${day.toISOString().slice(0, 10)}`
    );
    const planned = model.dayFor(day, options.sessionsPerDay).visitors;
    const starts = sessionStarts(rng, model, archetype, day, planned, NO_LIMIT);
    for (const start of starts) {
      // Later sessions never change earlier ones, so stopping here keeps
      // every run that reaches `until` identical up to it.
      if (start.getTime() >= untilMs) {
        return { sessions };
      }
      const visitor = world.pick(rng, start);
      const referrer = rng.pick(archetype.referrers);
      const utm = rng.chance(archetype.campaignChance)
        ? utmFor(rng.pick(CAMPAIGNS))
        : {};
      const personAtStart = visitor.identified ? visitor.person : null;
      const journey = new Journey(
        rng,
        start,
        archetype.dwellMedianSeconds,
        personAtStart
      );
      archetype.journey(rng, journey, visitor);
      const id = rng.sessionId();
      const events = journey.events.filter((event) => !event.ai);
      const last = journey.events.at(-1);
      if (!last) {
        continue;
      }
      world.touch(visitor, last.at, {
        identified: journey.identified !== null,
        anonymousEvents: journey.events.some((event) => event.person === null),
      });
      if (events.length === 0) {
        continue;
      }
      sessions += 1;
      onSession({
        id,
        start,
        deviceId: visitor.window.id,
        userAgent: visitor.userAgent,
        device: visitor.device,
        geo: visitor.geo,
        personAtStart,
        referrer,
        utm,
        events,
      });
    }
  }
  return { sessions };
}
