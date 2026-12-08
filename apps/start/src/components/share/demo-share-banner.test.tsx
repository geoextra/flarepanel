// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { DemoShareBanner } from './demo-share-banner';
import { isDemoShare, parseDemoShareIds } from '@/utils/demo-share';

const context = vi.hoisted(() => ({ demoShareIds: [] as string[] }));
vi.mock('@/hooks/use-app-context', () => ({
  useAppContext: () => context,
}));

describe('parseDemoShareIds', () => {
  test('reads a comma-separated list, ignoring blanks and spaces', () => {
    expect(parseDemoShareIds(' abc, def ,,')).toEqual(['abc', 'def']);
    expect(parseDemoShareIds('')).toEqual([]);
    expect(parseDemoShareIds(undefined)).toEqual([]);
  });

  test('matches whole ids only', () => {
    expect(isDemoShare('abc', ['abc'])).toBe(true);
    expect(isDemoShare('ab', ['abc'])).toBe(false);
    expect(isDemoShare('', [''])).toBe(false);
    expect(isDemoShare('abc', undefined)).toBe(false);
  });
});

describe('DemoShareBanner', () => {
  afterEach(cleanup);

  test('says the data is sample data and links to sign-up on a demo share', () => {
    context.demoShareIds = ['demo1'];
    render(<DemoShareBanner shareId="demo1" />);
    expect(screen.getByText(/Demo with sample data/)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Start free' }).getAttribute('href')
    ).toBe('/onboarding');
  });

  test('renders nothing on any other share', () => {
    context.demoShareIds = ['demo1'];
    const { container } = render(<DemoShareBanner shareId="other" />);
    expect(container.innerHTML).toBe('');
  });
});
