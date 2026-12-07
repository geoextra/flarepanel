import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'analytics-wordpress-framer-webflow',
  coverTitle: 'Analytics for WordPress, Framer and Webflow',
  title: 'Cookieless analytics for WordPress, Framer and Webflow, without code',
  description:
    'FlarePanel now has a WordPress plugin, a Framer plugin and a Webflow app. Paste a client ID and your site is tracked. On WordPress the plugin also shows which AI crawlers read your pages, and records WooCommerce orders as revenue.',
  date: '2026-12-01',
  author: 'FlarePanel team',
  tags: ['Announcement', 'Guides'],
  faq: [
    {
      q: 'How do I add privacy-friendly analytics to a WordPress site?',
      a: 'Install the FlarePanel Analytics plugin, create a project at flarepanel.dev, and paste its client ID under Settings → FlarePanel. FlarePanel sets no tracking cookies. Logged-in administrators and editors are left out of the numbers by default.',
    },
    {
      q: 'Can I see GPTBot or ClaudeBot visits on WordPress?',
      a: 'Yes. AI crawlers do not run JavaScript, so script-based analytics never sees them. With your client secret, the FlarePanel plugin reports bot page requests from your server, and FlarePanel shows which crawler read which page and where it got errors.',
    },
    {
      q: 'How do I add analytics to Framer without editing code?',
      a: 'Open the FlarePanel Analytics plugin from the Framer Marketplace, paste your client ID and click Install, then publish. The plugin writes the tracking script into your site’s custom code.',
    },
    {
      q: 'Does FlarePanel work on Webflow?',
      a: 'Yes. The FlarePanel for Webflow app adds the script through Webflow’s API, which also works on free sites. Pasting the snippet into Site settings → Custom code yourself needs a paid site plan.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short version:</strong> create a project at flarepanel.dev, copy
        its client ID, and paste it into the{' '}
        <A href="https://docs.flarepanel.dev/integrations/wordpress">
          WordPress plugin
        </A>{' '}
        or the{' '}
        <A href="https://www.framer.com/marketplace/plugins/flarepanel-analytics/">
          Framer plugin
        </A>
        . On Webflow, paste one snippet into your site settings. No cookies, and
        nothing else to configure.
      </Callout>

      <p>
        Most of the web is not built in a code editor. It is built in WordPress,
        Framer and Webflow, by people who would rather not touch a{' '}
        <Code>&lt;script&gt;</Code> tag. So far, adding FlarePanel meant doing
        exactly that. Now each of the three has a connector that does it for
        you, and works with FlarePanel Cloud or your own self-hosted install.
      </p>

      <h2>WordPress: more than a tracking tag</h2>
      <p>
        The FlarePanel Analytics plugin adds the tracking script to every public
        page. That part you would expect. Three things go further, because
        WordPress runs code on your server:
      </p>
      <ul>
        <li>
          <strong>AI crawlers.</strong> GPTBot, ClaudeBot, PerplexityBot and the
          rest download your HTML and leave; they never run JavaScript, so no
          script-based tool can count them. With your client secret, the plugin
          reports bot page requests after the page has gone out, so visitors
          never wait for it. The{' '}
          <A href="/blog/track-ai-crawlers">Bots &amp; AI crawlers page</A> then
          shows which bot read which page, and which pages answered it with an
          error. Human visits are never sent this way.
        </li>
        <li>
          <strong>WooCommerce revenue.</strong> Each order is sent once, from
          the order-received page, with its total and currency. Because it comes
          from the visitor’s browser, the sale is tied to the session, so you
          see which sources and pages bring buyers.
        </li>
        <li>
          <strong>Your team stays out.</strong> Logged-in administrators and
          editors are not counted, and you choose the roles.
        </li>
      </ul>
      <p>
        There is also a box on the WordPress dashboard with your traffic chart,
        filters for developers who want to change what is sent, and an{' '}
        <em>External services</em> section in the readme that says exactly what
        leaves your site.
      </p>
      <p>
        The plugin is in review for the WordPress.org directory. Until it is
        listed, download the zip from the{' '}
        <A href="https://docs.flarepanel.dev/integrations/wordpress">
          WordPress guide
        </A>{' '}
        and upload it under{' '}
        <strong>Plugins → Add New Plugin → Upload Plugin</strong>.
      </p>
      <Callout>
        Pages served from a full-page cache never reach WordPress, so crawler
        visits to them are not reported by the plugin. If your site sits behind
        Cloudflare,{' '}
        <A href="https://docs.flarepanel.dev/tracking/ai-crawlers#connect-cloudflare-no-code">
          connect Cloudflare
        </A>{' '}
        as well: it reads crawler traffic straight from your zone.
      </Callout>

      <h2>Framer: install, publish, done</h2>
      <p>
        The{' '}
        <A href="https://www.framer.com/marketplace/plugins/flarepanel-analytics/">
          FlarePanel Analytics plugin
        </A>{' '}
        is live in the Framer Marketplace. Open it, paste your client ID, click{' '}
        <strong>Install</strong> and publish your site. The plugin writes the
        script into the site’s custom code, at the end of the body, and warns
        you first if something else is already there. Clicks on links to other
        sites are counted, and you can turn any layer into an event by giving it
        a <Code>data-track</Code> custom attribute.
      </p>

      <h2>Webflow: one snippet today, an app soon</h2>
      <p>
        On a site with a paid site plan, you can paste this into{' '}
        <strong>Site settings → Custom code → Head code</strong>, with your
        client ID, and publish:
      </p>
      <Pre lang="html">{`<script>
  window.op=window.op||function(){var n=[];return new Proxy(function(){arguments.length&&n.push([].slice.call(arguments))},{get:function(t,r){return"q"===r?n:"call"===r||"apply"===r||"bind"===r?t[r]:function(){n.push([r].concat([].slice.call(arguments)))}},has:function(t,r){return"q"===r}})}();
  window.op('init', {
    clientId: 'YOUR_CLIENT_ID',
    trackScreenViews: true,
    trackOutgoingLinks: true,
    trackAttributes: true,
  });
</script>
<script src="https://flarepanel.dev/op1.js" defer async></script>`}</Pre>
      <p>
        A Webflow app that does this for you is on its way: sign in with
        Webflow, pick a site, paste the client ID. It adds or removes only its
        own script and does not keep your Webflow access.
      </p>

      <h2>What you get, whichever you use</h2>
      <ul>
        <li>Visitors, sessions, sources, pages, countries and devices.</li>
        <li>
          Outbound link clicks and <Code>data-track</Code> events, without
          writing code.
        </li>
        <li>
          No tracking cookies and nothing stored in the visitor’s browser.
        </li>
        <li>
          The full FlarePanel dashboard: funnels, retention, realtime, and the
          AI analyst that answers questions about your traffic (with your own AI
          key).
        </li>
      </ul>
      <p>
        All three connectors are open source, in the{' '}
        <A href="https://github.com/flarepanel-dev/flarepanel/tree/main/integrations">
          FlarePanel repository
        </A>
        . If you run your own FlarePanel, each one has a self-hosted setting for
        your API address. If you do not have an account yet,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          the Free plan covers 3,000 events a month
        </A>
        , no card needed.
      </p>
    </>
  );
}
