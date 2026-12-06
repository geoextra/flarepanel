// Deploys an install whose settings are not in the repository: its addresses,
// database and bucket live in CI secrets, as JSON laid over the self-hosting
// templates (apps/worker/wrangler.jsonc, apps/start/wrangler.jsonc). The
// workflow .github/workflows/deploy-install.yml uses it.
//
//   bun scripts/install-config.ts write <template.jsonc> <out.json> <ENV_NAME>
//       The template with the JSON in $ENV_NAME laid over it: objects are
//       merged, a list of objects entry by entry, anything else is replaced,
//       and `null` removes a key. So the secret only names what differs, and
//       what the template gains upstream still reaches the install.
//
//   bun scripts/install-config.ts run -- <command...>
//       Runs the command and prints its output without the install's
//       settings: on a public repository the run's log is public too.

import { readFileSync, writeFileSync } from 'node:fs';

// Every secret that holds settings, for `run` to know what to leave out.
const SETTINGS_ENV_NAMES = ['API_CONFIG', 'DASHBOARD_CONFIG'];
// Shorter values ("eu", "false", "DB") say nothing and are everywhere.
const MIN_REDACTED_LENGTH = 8;
const REDACTED = '***';
const ELLIPSIS = '...';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const isObject = (value: Json | undefined): value is { [key: string]: Json } =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function layOver(base: Json | undefined, over: Json): Json {
  if (isObject(base) && isObject(over)) {
    const merged: { [key: string]: Json } = { ...base };
    for (const [key, value] of Object.entries(over)) {
      if (value === null) {
        delete merged[key];
      } else {
        merged[key] = layOver(base[key], value);
      }
    }
    return merged;
  }
  const areObjectLists =
    Array.isArray(base) &&
    Array.isArray(over) &&
    base.every(isObject) &&
    over.every(isObject);
  if (areObjectLists) {
    const length = Math.max(base.length, over.length);
    return Array.from({ length }, (_, index) =>
      index < over.length ? layOver(base[index], over[index]) : base[index]
    );
  }
  return over;
}

function strings(value: Json): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(strings);
  }
  return isObject(value) ? Object.values(value).flatMap(strings) : [];
}

/** Each setting, and the parts of an address, longest first. */
export function secretsIn(settings: Json[]): string[] {
  const found = new Set<string>();
  for (const value of settings.flatMap(strings)) {
    for (const part of [value, ...value.split(/[/.:]+/)]) {
      if (part.length >= MIN_REDACTED_LENGTH) {
        found.add(part);
      }
    }
  }
  return [...found].sort((a, b) => b.length - a.length);
}

export function redact(text: string, secrets: string[]): string {
  let redacted = text;
  // wrangler shortens a long value to its start and an ellipsis.
  for (const secret of secrets) {
    for (let end = secret.length - 1; end >= MIN_REDACTED_LENGTH; end--) {
      redacted = redacted.replaceAll(
        `${secret.slice(0, end)}${ELLIPSIS}`,
        REDACTED
      );
    }
  }
  for (const secret of secrets) {
    redacted = redacted.replaceAll(secret, REDACTED);
  }
  return redacted;
}

function settingsFrom(name: string): Json {
  const raw = process.env[name];
  if (!raw) {
    throw new Error(`${name} is not set`);
  }
  return JSON.parse(raw) as Json;
}

async function main(args: string[]): Promise<number> {
  const [command, ...rest] = args;
  if (command === 'write') {
    const [template, out, name] = rest;
    if (!(template && out && name)) {
      throw new Error('write <template.jsonc> <out.json> <ENV_NAME>');
    }
    const base = Bun.JSONC.parse(readFileSync(template, 'utf8')) as Json;
    const config = layOver(base, settingsFrom(name));
    writeFileSync(out, `${JSON.stringify(config, null, 2)}\n`);
    return 0;
  }
  if (command === 'run' && rest[0] === '--' && rest.length > 1) {
    const secrets = secretsIn(
      SETTINGS_ENV_NAMES.filter((name) => process.env[name]).map(settingsFrom)
    );
    const child = Bun.spawn(rest.slice(1), {
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ]);
    process.stdout.write(redact(stdout, secrets));
    process.stderr.write(redact(stderr, secrets));
    return exitCode;
  }
  throw new Error('usage: write … | run -- <command...>');
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
