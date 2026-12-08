import { Mail } from 'lucide-react';
import { Container, Logo, StartFreeButton } from './ui';
import { LEGAL_DRAFT } from '@/lib/legal';
import { site } from '@/lib/site';

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      ...(site.liveDemo ? [{ label: 'Live demo', href: site.liveDemo }] : []),
      { label: 'Pricing', href: '/pricing' },
      { label: 'Compare', href: '/compare' },
      { label: 'Hosted or self-hosted', href: '/#run' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'FAQ', href: '/#faq' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { label: 'Docs', href: site.docs },
      { label: 'Quickstart', href: `${site.docs}/getting-started/quickstart` },
      { label: 'MCP server', href: `${site.docs}/features/mcp` },
      { label: 'Self-hosting', href: `${site.docs}/self-hosting` },
      { label: 'Source code', href: site.github },
      { label: 'Report an issue', href: site.issues },
      { label: 'Free tools', href: '/tools' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: site.contact },
      { label: 'FlarePanel on X', href: site.x },
      {
        label: 'GitHub organization',
        href: 'https://github.com/flarepanel-dev',
      },
    ],
  },
  // Hidden while LEGAL_DRAFT (lib/legal.ts) is true.
  {
    title: 'Trust',
    links: [
      { label: 'Status', href: site.status },
      { label: 'Security', href: `${site.docs}/security` },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'DPA', href: '/dpa' },
      { label: 'Subprocessors', href: '/subprocessors' },
      { label: 'Refunds', href: '/refunds' },
    ],
  },
] as const;

export function ClosingCta() {
  return (
    <section
      aria-labelledby="cta-title"
      className="relative border-rule border-t"
    >
      <Container className="grid gap-10 py-24 sm:py-32 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
        <div>
          <h2
            className="display max-w-[16ch] text-[40px] sm:text-[56px] lg:text-[68px]"
            id="cta-title"
          >
            Start with 3,000 free events a month.
          </h2>
          <p className="mt-5 max-w-[56ch] text-[16px] text-muted leading-[1.6]">
            No card and every feature. Move to a paid plan when you grow, or
            take the same code to your own Cloudflare account.
          </p>
        </div>
        <div className="flex flex-col gap-4 lg:items-end">
          <div className="flex flex-wrap gap-3">
            <StartFreeButton />
            <a
              className="group inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] border border-rule-strong px-[18px] font-medium text-[15px] text-paper transition-[background-color,border-color] duration-200 ease-out-expo hover:border-faint hover:bg-raised"
              href={site.contact}
            >
              <Mail aria-hidden className="size-4" strokeWidth={1.8} />
              Talk to us
            </a>
          </div>
          <p className="text-[13.5px] text-faint">
            Questions about volume, self-hosting or data?{' '}
            <a
              className="text-soft underline decoration-rule-strong underline-offset-[0.22em] transition-colors hover:decoration-ember"
              href={site.contact}
            >
              hello@flarepanel.dev
            </a>
          </p>
        </div>
      </Container>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-rule border-t">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-12 py-14 md:grid-cols-4 lg:grid-cols-[minmax(0,1fr)_repeat(4,150px)]">
        <div className="col-span-2 md:col-span-4 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-[38ch] text-[14px] text-faint leading-[1.6]">
            Open-source web and product analytics on Cloudflare. An independent
            fork of OpenPanel, not affiliated with OpenPanel or Cloudflare.
          </p>
        </div>
        {COLUMNS.filter(
          (column) => !(LEGAL_DRAFT && column.title === 'Trust')
        ).map((column) => (
          <nav aria-label={column.title} key={column.title}>
            <h2 className="font-medium text-[13px] text-soft">
              {column.title}
            </h2>
            <ul className="mt-4 grid gap-2.5 text-[14px]">
              {column.links.map((link) => (
                <li key={link.label}>
                  <a
                    className="text-muted transition-colors hover:text-paper"
                    href={link.href}
                    rel={link.href.startsWith('http') ? 'noopener' : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container className="flex flex-wrap justify-between gap-3 border-rule border-t py-6 text-[13px] text-faint">
        <span>
          © 2026 FlarePanel contributors · AGPL-3.0 ·{' '}
          <a
            className="transition-colors hover:text-paper"
            href={`${site.github}/blob/main/NOTICE.md`}
            rel="noopener"
          >
            Notices
          </a>
        </span>
        <span>Served from Cloudflare Workers</span>
        <p className="w-full text-[12px] text-faint">
          Cloudflare, the Cloudflare logo, Cloudflare Workers, Durable Objects,
          R2, D1 and Queues, and their product icons are trademarks and/or
          registered trademarks of Cloudflare, Inc. in the United States and
          other jurisdictions. FlarePanel is not affiliated with or endorsed by
          Cloudflare.
        </p>
      </Container>
    </footer>
  );
}
