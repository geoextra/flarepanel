import { beforeEach, describe, expect, it } from 'vitest';
import {
  isResumablePath,
  rememberReturnPath,
  takeReturnPath,
} from './resume-after-sign-in';

const CONSENT = '/oauth/consent?request=abc.def';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage(),
    configurable: true,
  });
});

describe('resume after sign-in', () => {
  it('returns the stored consent path once', () => {
    rememberReturnPath(CONSENT);
    expect(takeReturnPath()).toBe(CONSENT);
    expect(takeReturnPath()).toBeNull();
  });

  it('ignores paths that are not resumable', () => {
    for (const path of [
      'https://evil.example.com',
      '//evil.example.com',
      '/settings',
    ]) {
      expect(isResumablePath(path)).toBe(false);
      rememberReturnPath(path);
      expect(takeReturnPath()).toBeNull();
    }
  });

  it('forgets a path after 30 minutes', () => {
    rememberReturnPath(CONSENT);
    expect(takeReturnPath(Date.now() + 31 * 60 * 1000)).toBeNull();
  });

  it('refuses a tampered value', () => {
    localStorage.setItem(
      'fp:resume-after-sign-in',
      JSON.stringify({ path: 'https://evil.example.com', at: Date.now() })
    );
    expect(takeReturnPath()).toBeNull();
    localStorage.setItem('fp:resume-after-sign-in', 'not json');
    expect(takeReturnPath()).toBeNull();
  });
});
