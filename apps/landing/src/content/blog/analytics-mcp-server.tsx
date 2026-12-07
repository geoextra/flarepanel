import { A, Callout, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'analytics-mcp-server',
  coverTitle: 'Ask your analytics from Claude',
  title:
    'Analytics with an MCP server: ask Claude or Cursor about your traffic',
  description:
    'FlarePanel has an MCP server, so Claude, Cursor, Windsurf, VS Code and Raycast can read your analytics: traffic, pages, funnels, retention, Search Console and AI crawler hits. Here is how to connect it in two minutes.',
  date: '2026-11-29',
  updated: '2026-12-07',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'Which analytics tool has an MCP server so AI assistants can query my data?',
      a: 'FlarePanel, an open-source analytics tool, runs an MCP server at https://api.flarepanel.dev/mcp (or your own API address when self-hosted). Claude, Cursor, Windsurf, VS Code and Raycast can read traffic, pages, sources, events, funnels, retention, profiles, Search Console data and AI crawler hits with a read-only token.',
    },
    {
      q: 'Can the AI change my data?',
      a: 'Not with a read client: it can only read one project. A root client can also create, edit and delete dashboards and reports, so give AI tools a read client unless they need to edit.',
    },
    {
      q: 'Is the MCP server available when self-hosting?',
      a: 'Yes. It is your own API address followed by /mcp, with the same tokens.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> FlarePanel runs an MCP server at{' '}
        <code>https://api.flarepanel.dev/mcp</code>. Create a read-only token in
        the dashboard, add the server to Claude, Cursor or another MCP tool, and
        ask questions such as “which pages lost the most traffic this week?”
      </Callout>

      <h2>What MCP gives you</h2>
      <p>
        The Model Context Protocol lets an AI tool call other services for
        facts. With FlarePanel connected, your assistant stops guessing and
        reads the real numbers: it calls FlarePanel, gets the data and answers
        with it.
      </p>

      <h2>Connect it in two steps</h2>
      <p>
        <strong>1. Create a token.</strong> In the dashboard, open{' '}
        <strong>Project settings → MCP</strong>, press{' '}
        <strong>Create MCP client</strong> and pick <strong>Read</strong>. Copy
        the token; it is shown once.
      </p>
      <p>
        <strong>2. Add the server to your tool.</strong> For Claude Code:
      </p>
      <Pre lang="bash">{`claude mcp add --transport http flarepanel https://api.flarepanel.dev/mcp \\
  --header "Authorization: Bearer YOUR_TOKEN"`}</Pre>
      <p>
        Claude Desktop, Cursor, Windsurf, VS Code (Copilot) and Raycast use the
        same address and header; the dashboard’s MCP tab has a ready snippet for
        each.
      </p>

      <h2>What your assistant can read</h2>
      <ul>
        <li>
          Visitors, sessions, bounce rate, session length, pageviews and revenue
          over any date range
        </li>
        <li>
          Top pages, entry and exit pages, referrers, countries and devices
        </li>
        <li>Events and their properties, sessions, profiles and groups</li>
        <li>Funnels, retention and the paths people take</li>
        <li>Your saved dashboards and reports</li>
        <li>Google Search Console clicks, impressions and queries</li>
        <li>
          AI crawler hits: which bots read which pages, and where they got
          errors
        </li>
      </ul>

      <h2>Questions worth asking</h2>
      <ul>
        <li>“Which sources brought the most sign-ups last month?”</li>
        <li>“Where do people drop out of the checkout funnel?”</li>
        <li>“Which pages does GPTBot read most, and do any return 404?”</li>
        <li>“Which Search Console queries grew this week?”</li>
      </ul>

      <h2>Keep the token safe</h2>
      <p>
        Anyone with the token can read what the client can read. Use a read
        client unless the tool needs to edit dashboards, and delete the client
        under <strong>Project settings → Clients / API keys</strong> to revoke
        it.
      </p>

      <h2>Read next</h2>
      <p>
        The full reference is in{' '}
        <A href="https://docs.flarepanel.dev/features/mcp">the MCP docs</A>.
        FlarePanel also has a built-in AI assistant that runs on{' '}
        <A href="/blog/ai-analytics-own-key">your own AI key</A>. To try it,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          create a project
        </A>
        ; the Free plan covers 3,000 events a month, no card needed.
      </p>
    </>
  );
}
