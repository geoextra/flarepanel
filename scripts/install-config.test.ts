import { describe, expect, test } from 'bun:test';
import { layOver, redact, secretsIn } from './install-config';

describe('layOver', () => {
  test('merges objects, replaces values and removes what is null', () => {
    const template = {
      name: 'api',
      send_email: [{ name: 'EMAIL' }],
      vars: { NODE_ENV: 'production', API_URL: 'https://api.example.com' },
    };
    const settings = {
      send_email: null,
      vars: { API_URL: 'https://api.mine.test', ALLOW_REGISTRATION: 'false' },
    };

    expect(layOver(template, settings)).toEqual({
      name: 'api',
      vars: {
        NODE_ENV: 'production',
        API_URL: 'https://api.mine.test',
        ALLOW_REGISTRATION: 'false',
      },
    });
  });

  test('merges a list of objects entry by entry and keeps the rest', () => {
    const template = {
      d1_databases: [{ binding: 'DB', database_id: '<yours>' }],
      consumers: [
        { queue: 'jobs', max_retries: 5 },
        { queue: 'jobs-dlq', max_retries: 3 },
      ],
      crons: ['* * * * *'],
    };
    const settings = {
      d1_databases: [{ database_id: 'abc' }],
      consumers: [{ queue: 'jobs-eu' }],
      crons: ['*/5 * * * *'],
    };

    expect(layOver(template, settings)).toEqual({
      d1_databases: [{ binding: 'DB', database_id: 'abc' }],
      consumers: [
        { queue: 'jobs-eu', max_retries: 5 },
        { queue: 'jobs-dlq', max_retries: 3 },
      ],
      crons: ['*/5 * * * *'],
    });
  });
});

describe('redact', () => {
  const secrets = secretsIn([
    { vars: { API_URL: 'https://analytics-api.mine-company.test' } },
    { d1_databases: [{ database_id: '0f0f0f0f-aaaa' }], jurisdiction: 'eu' },
  ]);

  test('leaves out a setting, also where wrangler shortened it', () => {
    const log =
      'env.API_URL ("https://analytics-api.mine-compa...")\n' +
      'analytics-api.mine-company.test (custom domain)\n' +
      'database 0f0f0f0f-aaaa in eu';

    const redacted = redact(log, secrets);

    expect(redacted).not.toContain('analytics-api');
    expect(redacted).not.toContain('mine-compa');
    expect(redacted).not.toContain('0f0f0f0f-aaaa');
    expect(redacted).toContain('(custom domain)');
    expect(redacted).toContain('in eu');
  });
});
