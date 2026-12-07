import type { IChartEventItem } from '@flarepanel/core/modules/report/report.constants';

export const WEB_VITALS_EVENT = 'web_vitals';
export const WEB_VITALS_DOCS_URL =
  'https://docs.flarepanel.dev/tracking/web-vitals';

export type VitalId = 'lcp' | 'inp' | 'cls' | 'fcp' | 'ttfb';
export type VitalRating = 'good' | 'needs-improvement' | 'poor';

export interface Vital {
  id: VitalId;
  label: string;
  name: string;
  /** Google's "good" and "poor" limits. */
  good: number;
  poor: number;
  core: boolean;
}

export const VITALS: Vital[] = [
  {
    id: 'lcp',
    label: 'LCP',
    name: 'Largest Contentful Paint',
    good: 2500,
    poor: 4000,
    core: true,
  },
  {
    id: 'inp',
    label: 'INP',
    name: 'Interaction to Next Paint',
    good: 200,
    poor: 500,
    core: true,
  },
  {
    id: 'cls',
    label: 'CLS',
    name: 'Cumulative Layout Shift',
    good: 0.1,
    poor: 0.25,
    core: true,
  },
  {
    id: 'fcp',
    label: 'FCP',
    name: 'First Contentful Paint',
    good: 1800,
    poor: 3000,
    core: false,
  },
  {
    id: 'ttfb',
    label: 'TTFB',
    name: 'Time to First Byte',
    good: 800,
    poor: 1800,
    core: false,
  },
];

export function rateVital(vital: Vital, value: number): VitalRating {
  if (value <= vital.good) {
    return 'good';
  }
  return value <= vital.poor ? 'needs-improvement' : 'poor';
}

export function formatVital(id: VitalId, value: number): string {
  if (id === 'cls') {
    return value.toFixed(2);
  }
  return value >= 1000
    ? `${(value / 1000).toFixed(2)} s`
    : `${Math.round(value)} ms`;
}

export const RATING_LABEL: Record<VitalRating, string> = {
  good: 'Good',
  'needs-improvement': 'Needs improvement',
  poor: 'Poor',
};

export const RATING_DOT: Record<VitalRating, string> = {
  good: 'bg-emerald-500',
  'needs-improvement': 'bg-amber-500',
  poor: 'bg-red-500',
};

export const RATING_TEXT: Record<VitalRating, string> = {
  good: 'text-emerald-600 dark:text-emerald-400',
  'needs-improvement': 'text-amber-600 dark:text-amber-400',
  poor: 'text-red-600 dark:text-red-400',
};

/** One p75 series per vital, as the chart API expects them. */
export function vitalSeries(
  ids: VitalId[] = VITALS.map((v) => v.id)
): IChartEventItem[] {
  return ids.map((id) => ({
    id,
    name: WEB_VITALS_EVENT,
    displayName: `${VITALS.find((v) => v.id === id)?.label} p75`,
    segment: 'property_p75',
    property: `properties.${id}`,
    filters: [
      {
        id: `${id}-set`,
        name: `properties.${id}`,
        operator: 'isNotNull',
        value: [],
      },
    ],
    type: 'event',
  }));
}

export const SAMPLE_SERIES: IChartEventItem = {
  id: 'count',
  name: WEB_VITALS_EVENT,
  displayName: 'Page loads measured',
  segment: 'event',
  filters: [],
  type: 'event',
};
