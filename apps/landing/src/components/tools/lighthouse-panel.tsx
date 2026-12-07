'use client';

// The real-browser part of the SEO checker: Google Lighthouse via the
// PageSpeed Insights API, loaded next to the fast checks.

type Rating = 'good' | 'needs-improvement' | 'poor';

export interface PageSpeed {
  url: string;
  scores: {
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
  };
  lab: {
    lcpMs: number | null;
    cls: number | null;
    tbtMs: number | null;
    fcpMs: number | null;
    speedIndexMs: number | null;
  };
  field: {
    lcp: { ms: number; rating: Rating } | null;
    inp: { ms: number; rating: Rating } | null;
    cls: { value: number; rating: Rating } | null;
  } | null;
  issues: { category: string; id: string; title: string }[];
  opportunities: { id: string; title: string; savingsMs: number }[];
  cached: boolean;
}

export type LighthouseState =
  | { state: 'loading' }
  | { state: 'done'; result: PageSpeed }
  | { state: 'error'; error: string };

const RATING_TONE: Record<Rating, string> = {
  good: 'bg-up',
  'needs-improvement': 'bg-spark',
  poor: 'bg-crimson',
};
const RATING_LABEL: Record<Rating, string> = {
  good: 'Good',
  'needs-improvement': 'Needs work',
  poor: 'Poor',
};
const CATEGORY_LABEL: Record<string, string> = {
  accessibility: 'Accessibility',
  'best-practices': 'Best practices',
  seo: 'SEO',
};

/** Google's thresholds for the lab metrics. */
function labRating(metric: 'lcp' | 'cls' | 'tbt', value: number): Rating {
  const [good, poor] =
    metric === 'lcp'
      ? [2500, 4000]
      : metric === 'cls'
        ? [0.1, 0.25]
        : [200, 600];
  if (value <= good) {
    return 'good';
  }
  return value > poor ? 'poor' : 'needs-improvement';
}

function tone(score: number): string {
  if (score >= 90) {
    return 'text-up';
  }
  return score >= 50 ? 'text-spark' : 'text-crimson';
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

function Metric({
  label,
  value,
  rating,
}: {
  label: string;
  value: string;
  rating: Rating;
}) {
  return (
    <div className="rounded-xl border border-rule px-4 py-3">
      <div className="text-[13px] text-faint">{label}</div>
      <div className="mt-1 flex items-center gap-2">
        <span className="font-mono text-[18px] text-paper tabular-nums">
          {value}
        </span>
        <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
          <span
            aria-hidden
            className={`size-2 rounded-full ${RATING_TONE[rating]}`}
          />
          {RATING_LABEL[rating]}
        </span>
      </div>
    </div>
  );
}

export function LighthousePanel({ lh }: { lh: LighthouseState }) {
  return (
    <section
      aria-labelledby="seo-lighthouse-title"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-rule bg-panel"
      id="seo-lighthouse"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-rule border-b px-5 py-3">
        <h2
          className="font-semibold text-[16px] text-paper"
          id="seo-lighthouse-title"
        >
          Real browser test (Google Lighthouse, mobile)
        </h2>
        <p className="text-[13px] text-faint">
          {lh.state === 'done' && lh.result.cached
            ? 'Result from the last 24 hours'
            : 'Loads the page in Chrome, with JavaScript'}
        </p>
      </header>

      {lh.state === 'loading' ? (
        <p className="px-5 py-5 text-[14.5px] text-muted">
          Running Lighthouse in a real browser… this part takes 15 to 60
          seconds. The checks below are already done.
        </p>
      ) : null}

      {lh.state === 'error' ? (
        <p className="px-5 py-5 text-[14.5px] text-muted">{lh.error}</p>
      ) : null}

      {lh.state === 'done' ? (
        <div className="grid gap-6 px-5 py-5">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ['Performance', lh.result.scores.performance],
                ['Accessibility', lh.result.scores.accessibility],
                ['Best practices', lh.result.scores.bestPractices],
                ['SEO', lh.result.scores.seo],
              ] as const
            ).map(([label, score]) => (
              <li
                className="rounded-xl border border-rule px-4 py-3"
                key={label}
              >
                <div
                  className={`font-semibold text-[32px] tabular-nums leading-none tracking-[-0.03em] ${
                    score === null ? 'text-faint' : tone(score)
                  }`}
                >
                  {score ?? '–'}
                </div>
                <div className="mt-1.5 text-[13.5px] text-muted">{label}</div>
              </li>
            ))}
          </ul>

          {lh.result.field ? (
            <div>
              <h3 className="font-medium text-[15px] text-paper">
                Core Web Vitals from real Chrome users (last 28 days)
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {lh.result.field.lcp ? (
                  <Metric
                    label="Largest Contentful Paint"
                    rating={lh.result.field.lcp.rating}
                    value={seconds(lh.result.field.lcp.ms)}
                  />
                ) : null}
                {lh.result.field.inp ? (
                  <Metric
                    label="Interaction to Next Paint"
                    rating={lh.result.field.inp.rating}
                    value={`${lh.result.field.inp.ms} ms`}
                  />
                ) : null}
                {lh.result.field.cls ? (
                  <Metric
                    label="Cumulative Layout Shift"
                    rating={lh.result.field.cls.rating}
                    value={lh.result.field.cls.value.toFixed(2)}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="font-medium text-[15px] text-paper">
              Measured in this test (throttled phone)
            </h3>
            {lh.result.field ? null : (
              <p className="mt-1 text-[13.5px] text-faint">
                Not enough Chrome users visit this page for real-user data, so
                these lab numbers are the best guide.
              </p>
            )}
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {lh.result.lab.lcpMs !== null ? (
                <Metric
                  label="Largest Contentful Paint"
                  rating={labRating('lcp', lh.result.lab.lcpMs)}
                  value={seconds(lh.result.lab.lcpMs)}
                />
              ) : null}
              {lh.result.lab.tbtMs !== null ? (
                <Metric
                  label="Total Blocking Time"
                  rating={labRating('tbt', lh.result.lab.tbtMs)}
                  value={`${lh.result.lab.tbtMs} ms`}
                />
              ) : null}
              {lh.result.lab.cls !== null ? (
                <Metric
                  label="Cumulative Layout Shift"
                  rating={labRating('cls', lh.result.lab.cls)}
                  value={lh.result.lab.cls.toFixed(2)}
                />
              ) : null}
            </div>
          </div>

          {lh.result.opportunities.length ? (
            <div>
              <h3 className="font-medium text-[15px] text-paper">
                Biggest speed wins
              </h3>
              <ul className="mt-2 grid gap-1.5">
                {lh.result.opportunities.map((o) => (
                  <li
                    className="flex items-baseline justify-between gap-4 text-[14px] text-muted"
                    key={o.id}
                  >
                    <span>{o.title}</span>
                    <span className="shrink-0 font-mono text-[13px] text-paper tabular-nums">
                      −{seconds(o.savingsMs)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div>
            <h3 className="font-medium text-[15px] text-paper">
              Lighthouse findings after JavaScript ran
            </h3>
            {lh.result.issues.length ? (
              <ul className="mt-2 grid gap-1.5">
                {lh.result.issues.map((issue) => (
                  <li
                    className="flex items-start gap-2 text-[14px] text-muted"
                    key={issue.id}
                  >
                    <span
                      aria-hidden
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-spark"
                    />
                    <span>
                      <span className="text-faint">
                        {CATEGORY_LABEL[issue.category]}:{' '}
                      </span>
                      {issue.title.replace(/`/g, '')}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[14px] text-muted">
                No failed accessibility, best-practice or SEO audits.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
