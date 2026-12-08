// The public demo's two projects. The backfill and the demo-traffic Worker
// must use the same values (and the same DEMO_START), or the live traffic
// stops continuing the history: change them in one place, here.

import { archetypeById } from '../archetypes';
import type { Archetype } from '../archetypes/archetype';

export interface DemoProject {
  /** Short name used in env vars and CLI flags. */
  key: 'shop' | 'saas';
  archetype: Archetype;
  /** Mean sessions per day; weekdays, hours and noise shape it. */
  sessionsPerDay: number;
}

export const DEMO_SEED = 'flarepanel-demo-1';

/**
 * Acme Shop shows revenue, sources, campaigns and a six-step checkout funnel;
 * Acme SaaS shows signed-in users, retention and an activation funnel.
 * Together about 4,000 events a day (shop ~7 events per visit, SaaS ~5).
 */
export const DEMO_PROJECTS: readonly DemoProject[] = [
  { key: 'shop', archetype: archetypeById('ecommerce'), sessionsPerDay: 300 },
  { key: 'saas', archetype: archetypeById('saas'), sessionsPerDay: 200 },
];

export function demoProject(key: string): DemoProject {
  const project = DEMO_PROJECTS.find((candidate) => candidate.key === key);
  if (!project) {
    throw new Error(
      `Unknown demo project "${key}". Known: ${DEMO_PROJECTS.map((p) => p.key).join(', ')}`
    );
  }
  return project;
}

/** `YYYY-MM-DD` or a full ISO time; throws on anything else. */
export function parseDemoDate(value: string, name: string): Date {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw new Error(`${name} must be an ISO date, got "${value}"`);
  }
  return date;
}
