// Core Web Vitals from the browser's own Performance APIs, without a
// dependency: LCP, INP and CLS (the three Google ranks on), plus FCP and
// TTFB. They are measured for the page load and reported once, when the page
// is hidden or left, as one `web_vitals` event. Follows the definitions in
// https://web.dev/articles/vitals; a browser without the API for a metric
// leaves that metric out (Chromium has all five; Firefox and Safari fewer).

export interface WebVitals {
  /** Largest Contentful Paint, ms. */
  lcp?: number;
  /** Interaction to Next Paint, ms. */
  inp?: number;
  /** Cumulative Layout Shift, unitless. */
  cls?: number;
  /** First Contentful Paint, ms. */
  fcp?: number;
  /** Time to First Byte, ms. */
  ttfb?: number;
}

/** Google's "good" and "poor" limits for each metric. */
export const VITALS_THRESHOLDS = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
  fcp: [1800, 3000],
  ttfb: [800, 1800],
} as const;

type Entry = PerformanceEntry & {
  value?: number;
  hadRecentInput?: boolean;
  interactionId?: number;
  responseStart?: number;
  activationStart?: number;
};

function observe(
  type: string,
  callback: (entries: Entry[]) => void,
  extra: Record<string, unknown> = {}
): PerformanceObserver | null {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) {
      return null;
    }
    const observer = new PerformanceObserver((list) =>
      callback(list.getEntries() as Entry[])
    );
    observer.observe({
      type,
      buffered: true,
      ...extra,
    } as PerformanceObserverInit);
    return observer;
  } catch {
    return null;
  }
}

/** CLS: the largest burst of shifts (gaps under 1 s, at most 5 s long). */
export function clsFromShifts(
  shifts: { value: number; startTime: number }[]
): number {
  let worst = 0;
  let current = 0;
  let first = 0;
  let last = 0;
  for (const shift of shifts) {
    if (
      current > 0 &&
      shift.startTime - last < 1000 &&
      shift.startTime - first < 5000
    ) {
      current += shift.value;
    } else {
      current = shift.value;
      first = shift.startTime;
    }
    last = shift.startTime;
    worst = Math.max(worst, current);
  }
  return worst;
}

/**
 * INP: the slowest interaction, ignoring one outlier per 50 interactions,
 * which is how Chrome approximates the 98th percentile.
 */
export function inpFromInteractions(durations: number[]): number | undefined {
  if (durations.length === 0) {
    return undefined;
  }
  const sorted = [...durations].sort((a, b) => b - a);
  const skip = Math.min(sorted.length - 1, Math.floor(durations.length / 50));
  return sorted[skip];
}

/** Calls `report` once with the page's vitals, when it is hidden or left. */
export function collectWebVitals(report: (vitals: WebVitals) => void): void {
  if (
    typeof window === 'undefined' ||
    typeof PerformanceObserver === 'undefined'
  ) {
    return;
  }
  // A page opened in a background tab paints late for reasons that are not
  // the page's; its paint timings would skew the numbers.
  const startedHidden = document.visibilityState === 'hidden';
  const vitals: WebVitals = {};
  const shifts: { value: number; startTime: number }[] = [];
  const interactions = new Map<number, number>();
  let lcpDone = false;

  const navigation = performance.getEntriesByType?.('navigation')[0] as
    | Entry
    | undefined;
  const activation = navigation?.activationStart ?? 0;
  if (navigation?.responseStart && navigation.responseStart > 0) {
    vitals.ttfb = Math.max(0, navigation.responseStart - activation);
  }

  if (!startedHidden) {
    observe('paint', (entries) => {
      for (const entry of entries) {
        if (entry.name === 'first-contentful-paint') {
          vitals.fcp = Math.max(0, entry.startTime - activation);
        }
      }
    });
    observe('largest-contentful-paint', (entries) => {
      // biome-ignore lint/style/useAtIndex: the SDK compiles for ES2020 browsers.
      const last = entries[entries.length - 1];
      if (last && !lcpDone) {
        vitals.lcp = Math.max(0, last.startTime - activation);
      }
    });
    // The largest paint stops counting at the first input.
    const stopLcp = () => {
      lcpDone = true;
    };
    for (const type of ['keydown', 'click', 'pointerdown']) {
      addEventListener(type, stopLcp, { once: true, capture: true });
    }
  }

  observe('layout-shift', (entries) => {
    for (const entry of entries) {
      if (!entry.hadRecentInput && typeof entry.value === 'number') {
        shifts.push({ value: entry.value, startTime: entry.startTime });
      }
    }
  });

  const addInteraction = (entries: Entry[]) => {
    for (const entry of entries) {
      if (entry.interactionId) {
        interactions.set(
          entry.interactionId,
          Math.max(interactions.get(entry.interactionId) ?? 0, entry.duration)
        );
      }
    }
  };
  observe('event', addInteraction, { durationThreshold: 40 });
  observe('first-input', addInteraction);

  let sent = false;
  const send = () => {
    if (sent) {
      return;
    }
    sent = true;
    if (PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) {
      vitals.cls = clsFromShifts(shifts);
    }
    const inp = inpFromInteractions([...interactions.values()]);
    if (inp !== undefined) {
      vitals.inp = inp;
    }
    if (vitals.lcp === undefined && vitals.fcp === undefined) {
      return;
    }
    report(round(vitals));
  };
  addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') {
        send();
      }
    },
    { capture: true }
  );
  addEventListener('pagehide', send, { capture: true });
}

function round(vitals: WebVitals): WebVitals {
  const out: WebVitals = {};
  for (const [key, value] of Object.entries(vitals) as [
    keyof WebVitals,
    number,
  ][]) {
    if (Number.isFinite(value)) {
      out[key] =
        key === 'cls' ? Math.round(value * 1000) / 1000 : Math.round(value);
    }
  }
  return out;
}
