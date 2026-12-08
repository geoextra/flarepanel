export const site = {
  name: 'FlarePanel',
  url: 'https://flarepanel.dev',
  github: 'https://github.com/flarepanel-dev/flarepanel',
  docs: 'https://docs.flarepanel.dev',
  issues: 'https://github.com/flarepanel-dev/flarepanel/issues',
  license: 'https://github.com/flarepanel-dev/flarepanel/blob/main/LICENSE.md',
  signUp: 'https://dashboard.flarepanel.dev/onboarding',
  signIn: 'https://dashboard.flarepanel.dev/login',
  api: 'https://api.flarepanel.dev',
  openpanel: 'https://github.com/Openpanel-dev/openpanel',
  x: 'https://x.com/FlarePanel',
  youtube: 'https://www.youtube.com/@flarepanel',
  status: 'https://status.flarepanel.dev',
  contact: 'mailto:hello@flarepanel.dev',
  /** This site's own FlarePanel project (public client ID; see the privacy draft). */
  analyticsClientId: 'e0a1d852-11f9-4851-9e16-f2d3783da6fe',
  /** Public widget links of that project (dashboard → Settings → Widgets). */
  widgets: {
    realtime:
      'https://dashboard.flarepanel.dev/widget/realtime?shareId=eAJS2A&theme=dark',
    traffic:
      'https://dashboard.flarepanel.dev/widget/traffic?shareId=8wIAWF&theme=dark',
    counter:
      'https://dashboard.flarepanel.dev/widget/counter?shareId=2rD9XN&theme=dark',
  },
  /**
   * Read-only public overview of this site's own project (dashboard → Website →
   * Public). Referrers and campaigns from private or one-off sources are
   * folded into "Other" on shared views. Not linked while the share is
   * private; a sample-data demo will replace it.
   */
  demo: 'https://dashboard.flarepanel.dev/share/overview/IZWMRR',
  /**
   * The public live demo: the dashboard's shared overview of the synthetic
   * Acme data (https://dashboard.flarepanel.dev/share/overview/<id>). Every
   * "Live demo" link stays hidden while this is empty.
   */
  liveDemo: 'https://dashboard.flarepanel.dev/share/overview/kHeVH0' as string,
  description:
    'Open-source web and product analytics that runs entirely on Cloudflare. Realtime dashboards, session replay, funnels and an AI analyst, with no servers to run.',
} as const;

export const nav = [
  { label: 'Product', href: '/#product' },
  { label: 'Features', href: '/features' },
  ...(site.liveDemo ? [{ label: 'Live demo', href: site.liveDemo }] : []),
  { label: 'Pricing', href: '/pricing' },
  { label: 'Compare', href: '/compare' },
  { label: 'Docs', href: site.docs },
  { label: 'Blog', href: '/blog' },
] as const;
