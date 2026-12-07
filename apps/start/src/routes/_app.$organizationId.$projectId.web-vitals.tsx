import type { IChartSerie } from '@flarepanel/core/modules/report/report.constants';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { BookOpenIcon, GaugeIcon } from 'lucide-react';
import { useMemo } from 'react';
import { EmptyState } from '@/components/empty-state';
import { OverviewInterval } from '@/components/overview/overview-interval';
import { OverviewRange } from '@/components/overview/overview-range';
import { useOverviewOptions } from '@/components/overview/useOverviewOptions';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { ReportChartShortcut } from '@/components/report-chart/shortcut';
import { Skeleton } from '@/components/skeleton';
import { LinkButton } from '@/components/ui/button';
import {
  formatVital,
  RATING_DOT,
  RATING_LABEL,
  RATING_TEXT,
  rateVital,
  SAMPLE_SERIES,
  VITALS,
  type Vital,
  type VitalId,
  vitalSeries,
  WEB_VITALS_DOCS_URL,
} from '@/components/web-vitals/vitals';
import { Widget, WidgetBody, WidgetHead } from '@/components/widget';
import { useTRPC } from '@/integrations/trpc/react';
import { createProjectTitle, PAGE_TITLES } from '@/utils/title';

export const Route = createFileRoute(
  '/_app/$organizationId/$projectId/web-vitals'
)({
  component: Component,
  head: () => ({
    meta: [{ title: createProjectTitle(PAGE_TITLES.WEB_VITALS) }],
  }),
});

const PATH_BREAKDOWN = [{ id: 'path', name: 'path' }];
const MAX_PAGES = 20;

function Component() {
  const { projectId } = Route.useParams();
  const { range, startDate, endDate, interval } = useOverviewOptions();
  const trpc = useTRPC();
  const base = {
    projectId,
    range,
    startDate,
    endDate,
    interval,
    chartType: 'bar' as const,
    previous: false,
    lineType: 'monotone' as const,
    metric: 'sum' as const,
  };

  const totals = useQuery(
    trpc.chart.aggregate.queryOptions(
      { ...base, breakdowns: [], series: [SAMPLE_SERIES, ...vitalSeries()] },
      { placeholderData: keepPreviousData }
    )
  );
  const byPage = useQuery(
    trpc.chart.aggregate.queryOptions(
      {
        ...base,
        breakdowns: PATH_BREAKDOWN,
        series: [SAMPLE_SERIES, ...vitalSeries(['lcp', 'inp', 'cls'])],
      },
      { placeholderData: keepPreviousData }
    )
  );

  const values = useMemo(() => {
    const out: Partial<Record<VitalId | 'count', number>> = {};
    for (const serie of totals.data?.series ?? []) {
      const id = serieId(serie);
      if (id) {
        out[id] = serie.metrics.sum;
      }
    }
    return out;
  }, [totals.data]);

  const pages = useMemo(
    () => pageRows(byPage.data?.series ?? []),
    [byPage.data]
  );
  const measured = values.count ?? 0;
  const loading = totals.isLoading;

  return (
    <PageContainer>
      <PageHeader
        actions={
          <LinkButton
            href={WEB_VITALS_DOCS_URL}
            icon={BookOpenIcon}
            target="_blank"
            variant="outline"
          >
            Setup guide
          </LinkButton>
        }
        className="mb-8"
        description="How fast your pages load and respond for real visitors, at the 75th percentile, the value Google uses for search ranking."
        title="Web Vitals"
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <OverviewRange />
        <OverviewInterval />
      </div>

      {!loading && measured === 0 ? (
        <EmptyState
          description="Turn on trackWebVitals in the tracker. Each page load then sends one web_vitals event, with LCP, INP, CLS, FCP and TTFB, when the visitor leaves the page."
          icon={GaugeIcon}
          title="No Web Vitals yet"
          variant="page"
        >
          <LinkButton href={WEB_VITALS_DOCS_URL} target="_blank">
            How to turn it on
          </LinkButton>
        </EmptyState>
      ) : (
        <div className="space-y-8">
          <div className="card grid grid-cols-2 overflow-hidden rounded-md md:grid-cols-3 lg:grid-cols-5">
            {VITALS.map((vital) => (
              <VitalCard
                key={vital.id}
                loading={loading}
                value={values[vital.id]}
                vital={vital}
              />
            ))}
          </div>
          <p className="-mt-5 text-muted-foreground text-xs tabular-nums">
            {loading
              ? ' '
              : `From ${measured.toLocaleString()} ${measured === 1 ? 'page load' : 'page loads'}. Browsers without the API for a metric leave it out, so some metrics come mostly from Chromium browsers.`}
          </p>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {VITALS.filter((v) => v.core).map((vital) => (
              <Widget className="w-full" key={vital.id}>
                <WidgetHead>
                  <span className="title">{vital.label} p75 over time</span>
                </WidgetHead>
                <WidgetBody>
                  <ReportChartShortcut
                    chartType="linear"
                    endDate={endDate}
                    interval={interval}
                    options={{ hideTable: true }}
                    projectId={projectId}
                    range={range}
                    series={vitalSeries([vital.id])}
                    startDate={startDate}
                  />
                </WidgetBody>
              </Widget>
            ))}
          </div>

          <PagesTable loading={byPage.isLoading} rows={pages} />
        </div>
      )}
    </PageContainer>
  );
}

function serieId(serie: IChartSerie): VitalId | 'count' | null {
  const id = serie.event.id;
  if (id === 'count') {
    return 'count';
  }
  return VITALS.find((v) => v.id === id)?.id ?? null;
}

interface PageRow {
  path: string;
  count: number;
  lcp?: number;
  inp?: number;
  cls?: number;
}

function pageRows(series: IChartSerie[]): PageRow[] {
  const rows = new Map<string, PageRow>();
  for (const serie of series) {
    const path = serie.event.breakdowns?.path ?? serie.names.at(-1) ?? '';
    const id = serieId(serie);
    if (!(path && id)) {
      continue;
    }
    const row = rows.get(path) ?? { path, count: 0 };
    if (id === 'count') {
      row.count = serie.metrics.sum;
    } else if (id === 'lcp' || id === 'inp' || id === 'cls') {
      row[id] = serie.metrics.sum;
    }
    rows.set(path, row);
  }
  return [...rows.values()]
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_PAGES);
}

function VitalCard({
  vital,
  value,
  loading,
}: {
  vital: Vital;
  value: number | undefined;
  loading: boolean;
}) {
  const rating = value === undefined ? null : rateVital(vital, value);
  return (
    <div className="border-r border-b p-4 last:border-r-0">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sm">{vital.label}</span>
        {vital.core ? (
          <span className="rounded-full border px-1.5 py-px text-[10px] text-muted-foreground">
            Core
          </span>
        ) : null}
      </div>
      <div className="mt-0.5 truncate text-muted-foreground text-xs">
        {vital.name}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-7 w-20" />
      ) : (
        <div className="mt-3 font-semibold text-2xl tabular-nums">
          {value === undefined ? '—' : formatVital(vital.id, value)}
        </div>
      )}
      <div className="mt-1 flex items-center gap-1.5 text-xs">
        {rating ? (
          <>
            <span
              aria-hidden
              className={`size-1.5 rounded-full ${RATING_DOT[rating]}`}
            />
            <span className={RATING_TEXT[rating]}>{RATING_LABEL[rating]}</span>
          </>
        ) : (
          <span className="text-muted-foreground">
            {loading ? ' ' : 'No data'}
          </span>
        )}
      </div>
    </div>
  );
}

function Cell({ vital, value }: { vital: VitalId; value: number | undefined }) {
  const def = VITALS.find((v) => v.id === vital) as Vital;
  if (value === undefined) {
    return <span className="text-muted-foreground">—</span>;
  }
  const rating = rateVital(def, value);
  return (
    <span className="inline-flex items-center justify-end gap-1.5 tabular-nums">
      <span
        aria-hidden
        className={`size-1.5 rounded-full ${RATING_DOT[rating]}`}
      />
      <span className="sr-only">{RATING_LABEL[rating]}: </span>
      {formatVital(vital, value)}
    </span>
  );
}

function PagesTable({ rows, loading }: { rows: PageRow[]; loading: boolean }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="font-medium text-sm">Pages</h3>
        <span className="text-muted-foreground text-xs">
          p75 per page, busiest first
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground text-xs">
              <th className="px-4 py-2 font-medium">Page</th>
              <th className="px-4 py-2 text-right font-medium">Loads</th>
              <th className="px-4 py-2 text-right font-medium">LCP</th>
              <th className="px-4 py-2 text-right font-medium">INP</th>
              <th className="px-4 py-2 text-right font-medium">CLS</th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? [1, 2, 3].map((n) => (
                  <tr className="border-b last:border-b-0" key={n}>
                    <td className="px-4 py-2.5" colSpan={5}>
                      <Skeleton className="h-4 w-2/3" />
                    </td>
                  </tr>
                ))
              : rows.map((row) => (
                  <tr className="border-b last:border-b-0" key={row.path}>
                    <td className="max-w-[420px] truncate px-4 py-2.5 font-medium">
                      {row.path}
                    </td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">
                      {row.count.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Cell value={row.lcp} vital="lcp" />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Cell value={row.inp} vital="inp" />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Cell value={row.cls} vital="cls" />
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-muted-foreground text-xs">
            No pages measured in this period.
          </p>
        ) : null}
      </div>
    </div>
  );
}
