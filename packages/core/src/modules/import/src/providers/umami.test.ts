import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { parseUmamiEventData, UmamiProvider } from './umami';

/**
 * The umami provider fetches a caller-supplied `fileUrl`. Before
 * GHSA-cj2r-3x54-88h7 it used a bare `fetch`, which let any org member point it
 * at loopback, RFC1918 or 169.254.169.254 and read the upstream status back out
 * of `Import.errorMessage`. Both halves are covered here: the connection must
 * not happen, and nothing about the target may leak into the thrown message.
 */
describe('umami remote file SSRF guard', () => {
  let internalServer: http.Server;
  let internalPort: number;
  let hits: string[] = [];

  beforeAll(async () => {
    internalServer = http.createServer((req, res) => {
      hits.push(req.url ?? '');
      // A deliberately unmistakable status - if it ever surfaces in an error
      // message, the oracle is back.
      res.writeHead(418, { 'content-type': 'text/csv' });
      res.end('INTERNAL_ONLY_SECRET\n');
    });
    await new Promise<void>((resolve) =>
      internalServer.listen(0, '127.0.0.1', resolve)
    );
    internalPort = (internalServer.address() as AddressInfo).port;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => internalServer.close(() => resolve()));
  });

  const drain = async (fileUrl: string) => {
    const provider = new UmamiProvider('pid', {
      provider: 'umami',
      type: 'file',
      fileUrl,
      projectMapper: [],
    });

    for await (const _event of provider.parseSource()) {
      // parseSource must throw before yielding anything
    }
  };

  it('refuses a loopback fileUrl and never connects', async () => {
    hits = [];

    await expect(
      drain(`http://127.0.0.1:${internalPort}/secret.csv`)
    ).rejects.toThrow();

    expect(hits).toEqual([]);
  });

  it('refuses cloud instance metadata', async () => {
    await expect(
      drain('http://169.254.169.254/latest/meta-data/')
    ).rejects.toThrow();
  });

  it('does not leak the upstream status or URL in the error', async () => {
    hits = [];
    const target = `http://127.0.0.1:${internalPort}/secret.csv`;

    const caught = await drain(target).catch((err: unknown) => err as Error);

    expect(caught).toBeInstanceOf(Error);
    const error = caught as Error;
    // The old message was `Failed to fetch remote file: 418 I'm a Teapot`.
    expect(error.message).not.toContain('418');
    expect(error.message).not.toContain('Teapot');
    expect(error.message).not.toContain(target);
    expect(hits).toEqual([]);
  });
});

describe('umami optional event_data and revenue columns', () => {
  const provider = new UmamiProvider('pid', {
    provider: 'umami',
    type: 'file',
    fileUrl: 'https://example.com/export.csv',
    projectMapper: [],
  });
  const row = {
    website_id: 'site',
    session_id: 'session-1',
    visit_id: 'device-1',
    event_id: 'event-1',
    created_at: '2026-11-01T10:00:00.000Z',
    event_type: '2',
    hostname: 'shop.example.com',
    url_path: '/checkout',
  };

  it('reads event_data into properties, keeping server-set keys out', () => {
    const event = provider.transformEvent({
      ...row,
      event_name: 'purchase',
      page_title: 'Checkout',
      event_data: JSON.stringify({
        payment: 'card',
        items: 2,
        first_purchase: true,
        __bot: '0',
        __title: 'forged',
      }),
    } as never);
    expect(event.name).toBe('purchase');
    // Stored as strings, like every imported and tracked property.
    expect(event.properties).toMatchObject({
      payment: 'card',
      items: '2',
      first_purchase: 'true',
      __title: 'Checkout',
    });
    expect(event.properties.__bot).toBeUndefined();
    expect(event.revenue).toBeUndefined();
  });

  it('takes revenue only for a revenue event, and only a valid amount', () => {
    const revenue = (name: string, amount: string) =>
      provider.transformEvent({
        ...row,
        event_name: name,
        revenue: amount,
      } as never).revenue;
    expect(revenue('revenue', '129')).toBe(129);
    expect(revenue('revenue', 'abc')).toBeUndefined();
    expect(revenue('revenue', '-5')).toBeUndefined();
    expect(revenue('purchase', '129')).toBeUndefined();
  });

  it('leaves a plain Umami row as before', () => {
    const event = provider.transformEvent({
      ...row,
      event_type: '1',
      event_name: '',
    } as never);
    expect(event.name).toBe('screen_view');
    expect(event.properties).toEqual({});
    expect('revenue' in event).toBe(false);
  });

  it('ignores event_data that is not a JSON object', () => {
    expect(parseUmamiEventData('not json')).toEqual({});
    expect(parseUmamiEventData('[1,2]')).toEqual({});
    expect(parseUmamiEventData('"text"')).toEqual({});
    expect(parseUmamiEventData(undefined)).toEqual({});
  });
});
