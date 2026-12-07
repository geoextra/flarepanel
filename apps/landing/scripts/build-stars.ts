// Writes the GitHub star count for the nav's Star button at build time, so
// visitors' browsers never call GitHub. Keeps the last count if the API
// cannot be reached.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = join(import.meta.dir, '../src/lib/github-stars.json');
const repo = 'flarepanel-dev/flarepanel';
const previous = existsSync(file)
  ? (JSON.parse(readFileSync(file, 'utf8')) as { stars: number }).stars
  : 0;

let stars = previous;
try {
  const res = await fetch(`https://api.github.com/repos/${repo}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'flarepanel-landing-build',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (res.ok) {
    const data = (await res.json()) as { stargazers_count?: number };
    if (typeof data.stargazers_count === 'number') {
      stars = data.stargazers_count;
    }
  } else {
    console.warn(`stars: GitHub answered ${res.status}; keeping ${previous}`);
  }
} catch (error) {
  console.warn(`stars: ${(error as Error).message}; keeping ${previous}`);
}
writeFileSync(file, `${JSON.stringify({ stars }, null, 2)}\n`);
console.log(`stars: ${stars}`);
