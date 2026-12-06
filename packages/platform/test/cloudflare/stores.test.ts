import { env } from 'cloudflare:test';
import { describe, expect, test } from 'vitest';
import {
  createCloudflareStores,
  inJurisdiction,
} from '../../src/cloudflare/stores';
import { storeContract } from '../../src/testing/contract';

storeContract({ describe, test, expect }, 'cloudflare', () =>
  createCloudflareStores(env as never)
);

// workerd does not implement jurisdictions, so a stand-in namespace it is.
describe('jurisdiction', () => {
  const restricted = { name: 'restricted' };
  const namespace = {
    asked: [] as string[],
    jurisdiction(jurisdiction: string) {
      this.asked.push(jurisdiction);
      return restricted;
    },
  };

  test('restricts the namespace when one is set', () => {
    expect(inJurisdiction(namespace as never, 'eu')).toBe(restricted);
    expect(namespace.asked).toEqual(['eu']);
  });

  test('leaves the namespace alone without one', () => {
    expect(inJurisdiction(namespace as never, undefined)).toBe(namespace);
    expect(inJurisdiction(namespace as never, '')).toBe(namespace);
  });
});
