import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container, StartFreeButton } from '@/components/ui';
import {
  COMPARE_GROUPS,
  COMPARE_LOGOS,
  COMPARISONS,
  type Comparison,
  FLAREPANEL_GLANCE,
  GLANCE_COLUMNS,
  type Glance,
} from '@/lib/compare';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Compare FlarePanel with other analytics tools',
  description:
    'Sourced comparisons of FlarePanel with PostHog, Plausible, Google Analytics, Umami, Mixpanel, OpenPanel, Flareboard, Dataflare and more, on price, hosting, cookies and features.',
  path: '/compare',
  alternateTypes: { 'text/markdown': '/compare.md' },
});

// Tool column, four value columns, arrow. Shared by the header and every row
// so the columns line up down the whole page.
const ROW_GRID =
  'lg:grid lg:grid-cols-[minmax(0,1.55fr)_repeat(4,minmax(0,0.6fr))_18px] lg:items-center lg:gap-x-6';

const QUIET = new Set(['—', 'No', 'None']);

function Mark({ slug, name }: { slug?: string; name: string }) {
  const logo = slug ? COMPARE_LOGOS[slug] : { src: '/mark.svg' };
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-rule bg-raised font-semibold text-[16px] text-soft"
    >
      {logo ? (
        <img
          alt=""
          className={`object-contain ${logo.wide ? 'h-5 w-7' : 'size-[22px]'}`}
          decoding="async"
          height={22}
          loading="lazy"
          src={logo.src}
          width={logo.wide ? 28 : 22}
        />
      ) : (
        name.charAt(0)
      )}
    </span>
  );
}

function Values({ glance, own = false }: { glance: Glance; own?: boolean }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 pl-14 sm:grid-cols-4 lg:contents">
      {GLANCE_COLUMNS.map(({ key, label }) => {
        const value = glance[key];
        const tone = QUIET.has(value)
          ? 'text-faint'
          : own
            ? 'text-paper'
            : 'text-soft';
        return (
          <div className="min-w-0" key={key}>
            <dt className="text-[12.5px] text-faint lg:sr-only">{label}</dt>
            <dd
              className={`truncate text-[14.5px] tabular-nums lg:text-[15px] ${tone}`}
              title={value}
            >
              {value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Name({
  name,
  tagline,
  slug,
  own = false,
}: {
  name: string;
  tagline: string;
  slug?: string;
  own?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <Mark name={name} slug={slug} />
      <div className="min-w-0">
        <p className="font-semibold text-[17px] text-paper tracking-[-0.01em]">
          {own ? null : <span className="font-normal text-faint">vs </span>}
          {name}
        </p>
        <p className="mt-0.5 text-[14.5px] text-muted leading-[1.5]">
          {tagline}
        </p>
      </div>
    </div>
  );
}

function Row({ comparison }: { comparison: Comparison }) {
  return (
    <li>
      <Link
        className={`group -mx-4 block rounded-xl px-4 py-5 transition-colors duration-200 hover:bg-panel focus-visible:bg-panel sm:-mx-5 sm:px-5 ${ROW_GRID}`}
        href={`/compare/${comparison.slug}`}
      >
        <Name
          name={comparison.name}
          slug={comparison.slug}
          tagline={comparison.tagline}
        />
        <Values glance={comparison.glance} />
        <ArrowRight
          aria-hidden
          className="hidden size-[18px] text-faint transition-[color,translate] duration-200 ease-(--ease-out-expo) group-hover:translate-x-0.5 group-hover:text-ember lg:block"
        />
      </Link>
    </li>
  );
}

export default function CompareIndex() {
  return (
    <>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="pt-16 pb-24 sm:pt-20 sm:pb-28">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-end lg:gap-16">
            <h1 className="display max-w-[13ch] text-[44px] sm:text-[60px] lg:text-[68px]">
              FlarePanel, side by side.
            </h1>
            <p className="max-w-[52ch] text-[16px] text-muted leading-[1.6] sm:text-[17px] lg:pb-2">
              The tools people weigh us against. Every fact about them links to
              their own pages, and each comparison says when the other tool is
              the better fit.
            </p>
          </div>

          <div className="mt-14 sm:mt-20">
            <div
              aria-hidden
              className={`hidden border-rule border-b pb-3 text-[13px] text-faint ${ROW_GRID}`}
            >
              <span>Tool</span>
              {GLANCE_COLUMNS.map((column) => (
                <span key={column.key}>{column.label}</span>
              ))}
              <span />
            </div>

            <div className={`border-rule border-b py-5 ${ROW_GRID}`}>
              <Name
                name="FlarePanel"
                own
                tagline="Product analytics native to Cloudflare, AI crawlers included."
              />
              <Values glance={FLAREPANEL_GLANCE} own />
              <span className="hidden lg:block" />
            </div>

            {COMPARE_GROUPS.map((group) => {
              const items = COMPARISONS.filter((c) => c.group === group.id);
              if (items.length === 0) {
                return null;
              }
              return (
                <section
                  aria-labelledby={`group-${group.id}`}
                  className="mt-14"
                  key={group.id}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-rule border-b pb-3">
                    <h2
                      className="font-semibold text-[20px] text-paper tracking-[-0.015em]"
                      id={`group-${group.id}`}
                    >
                      {group.title}
                    </h2>
                    <p className="text-[14px] text-faint">{group.intro}</p>
                  </div>
                  <ul className="divide-y divide-rule">
                    {items.map((comparison) => (
                      <Row comparison={comparison} key={comparison.slug} />
                    ))}
                  </ul>
                </section>
              );
            })}

            <p className="mt-8 max-w-[80ch] text-[13.5px] text-faint leading-[1.6]">
              Short values for scanning. Each comparison has the full facts,
              notes and the official page each one comes from. Prices and plans
              change, so check the date on each page.
            </p>
          </div>

          <div className="mt-16 flex flex-col gap-5 rounded-2xl border border-rule bg-panel p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-semibold text-[20px] text-paper tracking-[-0.015em]">
                Try it next to what you use today
              </h2>
              <p className="mt-1.5 text-[15px] text-muted">
                Free for 3,000 events a month, no card. Both scripts can run
                side by side.
              </p>
            </div>
            <StartFreeButton />
          </div>
        </Container>
      </main>
      <Footer />
      <JsonLd data={breadcrumbs([['Compare', '/compare']])} />
    </>
  );
}
