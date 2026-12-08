// `bun run demo:backfill` — the public demo's history as an Umami CSV
// (gzipped), one file per project, for the dashboard's Umami import.
//
//   bun run demo:backfill --project shop --start 2026-10-01 --until 2026-12-08T10:00:00Z
//   options: --out <file> (default demo-<project>.csv.gz), --dry-run
//   env:     DEMO_START and DEMO_LIVE_FROM stand in for --start and --until
//
// --until must be the demo-traffic Worker's DEMO_LIVE_FROM: the file covers
// [start, until) and the Worker sends from `until` on, so nothing is missing
// or doubled. Why a file and not /track: ingest does not open sessions for
// events more than 15 minutes old (see umami-csv.ts).

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { DEMO_SEED, demoProject, parseDemoDate } from './config';
import { csvHeader, sessionCsvLines } from './umami-csv';
import { utcMidnight, walkDemo } from './walk';

const USAGE = `Usage: bun run demo:backfill --project <shop|saas> --start <YYYY-MM-DD> --until <ISO time> [--out file] [--dry-run]
`;
const MS_PER_DAY = 86_400_000;
/** Each project's Durable Object keeps 90 days of events (FLAREPANEL_EVENT_RETENTION_DAYS). */
const MAX_DAYS = 90;
const BYTES_PER_MB = 1_048_576;

function main(): void {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      project: { type: 'string' },
      start: { type: 'string' },
      until: { type: 'string' },
      out: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help || !values.project) {
    process.stdout.write(USAGE);
    return;
  }
  const project = demoProject(values.project);
  const start = utcMidnight(
    parseDemoDate(values.start ?? process.env.DEMO_START ?? '', '--start')
  );
  const until = parseDemoDate(
    values.until ?? process.env.DEMO_LIVE_FROM ?? '',
    '--until'
  );
  if (until.getTime() > Date.now()) {
    throw new Error(
      '--until is in the future; the import would store events that have not happened yet.'
    );
  }
  const days = (until.getTime() - start.getTime()) / MS_PER_DAY;
  if (days <= 0) {
    throw new Error('--until must be after --start.');
  }
  if (days > MAX_DAYS) {
    throw new Error(
      `${Math.ceil(days)} days: keep it to ${MAX_DAYS}, the project's Durable Object drops older events.`
    );
  }

  const chunks: string[] = [csvHeader()];
  let rows = 0;
  let sessions = 0;
  walkDemo(
    {
      seed: DEMO_SEED,
      archetype: project.archetype,
      sessionsPerDay: project.sessionsPerDay,
      start,
      until,
    },
    (session) => {
      const lines = sessionCsvLines(project.archetype, session, until);
      sessions += 1;
      rows += lines.length;
      chunks.push(lines.join(''));
    }
  );

  console.log(
    `${project.archetype.projectName}: ${sessions} sessions, ${rows} events, ${start.toISOString()} → ${until.toISOString()} (${days.toFixed(1)} days, ~${Math.round(rows / days)} events/day)`
  );
  if (values['dry-run']) {
    return;
  }
  const out = resolve(values.out ?? `demo-${project.key}.csv.gz`);
  const gzipped = gzipSync(chunks.join(''));
  writeFileSync(out, gzipped);
  console.log(
    `wrote ${out} (${(gzipped.byteLength / BYTES_PER_MB).toFixed(1)} MB). Upload it to a public URL and start an Umami import in the project's settings.`
  );
}

main();
