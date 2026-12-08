// Sends a person back to a page they had to leave to sign in. Sign-in has
// several endings (password, Google, GitHub, two-factor, a new account), and
// each lands on `/`; rather than thread a return path through all of them, the
// page stores it here and the root picks it up once a session exists.
//
// Only paths in RESUMABLE are followed, so a stored value can never send the
// browser off-site.

const KEY = 'fp:resume-after-sign-in';
const MAX_AGE_MS = 30 * 60 * 1000;
const RESUMABLE = ['/oauth/consent?'];

interface Stored {
  path: string;
  at: number;
}

export function isResumablePath(path: string): boolean {
  return RESUMABLE.some((prefix) => path.startsWith(prefix));
}

export function rememberReturnPath(path: string): void {
  if (!isResumablePath(path)) {
    return;
  }
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ path, at: Date.now() } satisfies Stored)
    );
  } catch {
    // Storage blocked: the person starts again from the app.
  }
}

/** The stored path, once; `null` when none, stale or not resumable. */
export function takeReturnPath(now = Date.now()): string | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw !== null) {
      localStorage.removeItem(KEY);
    }
  } catch {
    return null;
  }
  if (!raw) {
    return null;
  }
  try {
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (
      typeof stored.path !== 'string' ||
      typeof stored.at !== 'number' ||
      now - stored.at > MAX_AGE_MS ||
      !isResumablePath(stored.path)
    ) {
      return null;
    }
    return stored.path;
  } catch {
    return null;
  }
}
