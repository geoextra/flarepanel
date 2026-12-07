// One short YouTube video per blog post that has one. Each post page shows a
// click-to-play player (nothing loads from YouTube before the click), the
// transcript, and VideoObject structured data. Transcripts come from the
// caption files uploaded with the videos. Thumbnails live in
// public/blog/videos/<slug>.jpg and .webp.

export interface PostVideo {
  youtubeId: string;
  title: string;
  description: string;
  /** ISO date the video was published on YouTube. */
  uploadDate: string;
  /** ISO 8601 duration, as YouTube shows it. */
  duration: string;
  /** Spoken narration, in paragraphs. */
  transcript: string[];
}

export const POST_VIDEOS: Record<string, PostVideo> = {
  'track-ai-crawlers': {
    youtubeId: 'Jy-XRwk2_I4',
    title: 'Track AI crawlers on your website: GPTBot, ClaudeBot, ChatGPT-User',
    description:
      'Two ways to count AI crawlers such as GPTBot and ClaudeBot with FlarePanel: wrap your Cloudflare Worker, or connect Cloudflare with no code.',
    uploadDate: '2026-12-07',
    duration: 'PT1M45S',
    transcript: [
      "Is ChatGPT reading your website? AI crawlers fetch your pages every day. Here's how to see which ones. Google Analytics and similar tools run in the browser, so they only count visitors who run JavaScript. Crawlers download your HTML and leave. To see them, count them where the page is served: at the edge.",
      'Not every AI bot wants the same thing. AI answers fetch a page because a person just asked. AI search builds the index those answers use. AI training collects data for models. And search engines are the classic crawlers. Option one. If your site runs on Cloudflare Workers, wrap your Worker with crawl capture, from the FlarePanel SDK.',
      "Every response goes out unchanged, and known bots are reported after the response is sent. Option two needs no code at all. Create a read-only Cloudflare API token, paste it into FlarePanel, and crawler traffic syncs every hour, even on Cloudflare's free plan. Cloudflare samples busy sites, so these numbers are estimates.",
      'The Bots and AI crawlers page shows which bots came, which pages they read, and which ones hit errors. Bot hits never count as analytics events. FlarePanel. See which AI reads your site. The links are in the description.',
    ],
  },
  'analytics-mcp-server': {
    youtubeId: 'AupUZbrsgsQ',
    title: 'Analytics MCP server: ask Claude about your website traffic',
    description:
      'Connect Claude Code, Cursor or VS Code to FlarePanel with a read-only MCP token and ask about your traffic in plain language.',
    uploadDate: '2026-12-07',
    duration: 'PT1M43S',
    transcript: [
      'Ask Claude about your website traffic, in plain words, and get answers with your real numbers. How does it work? MCP is a standard way for AI tools to call other software. Your AI tool asks FlarePanel for the numbers, then answers in plain words. Step one: create a read token.',
      "In your project settings, open MCP and create a client with read access. It can read one project and change nothing. Copy the token: it's shown only once. Step two: add it to Claude Code with one command. Claude Desktop, Cursor, Windsurf, VS Code and Raycast use the same address, and the dashboard has a ready snippet for each.",
      "Now just ask. Which pages lost the most traffic this week? Claude calls FlarePanel's tools for the numbers, then answers. You can follow up in the same chat: why, which sources, which countries. It reads the same data as your dashboard. Your AI tool can read pages, sources, events, funnels, retention, Search Console and AI crawler data, over any date range.",
      'FlarePanel. Your analytics, in your AI tools. The setup guide is in the description.',
    ],
  },
  'cloudflare-web-analytics-alternative': {
    youtubeId: 'oyga1MbhXjE',
    title: "Cloudflare Web Analytics: what it doesn't track (and what to add)",
    description:
      'What Cloudflare Web Analytics leaves out, custom events and UTM campaigns, and how FlarePanel adds them next to it.',
    uploadDate: '2026-12-07',
    duration: 'PT1M41S',
    transcript: [
      "Cloudflare Web Analytics is free, private and one click away. Here's where it stops, and what to add when you need more. What it does well: pageviews, top pages, referrers, countries and devices, with no cookies, and it reports Core Web Vitals. For counting pageviews, that's often all a site needs.",
      "What it doesn't do. Per Cloudflare's own docs, it doesn't support custom events, and it doesn't log query strings, so no UTM campaigns. That means no sign-up or purchase tracking, no funnels, no retention, no session replay, and no AI crawler data. You don't have to switch.",
      "Keep Cloudflare for Core Web Vitals and add FlarePanel next to it; the two scripts don't conflict. Then send the events that matter to you: sign-ups, purchases and button clicks. You get visitors and pageviews like before, plus funnels from the events you send.",
      'Also retention, user profiles, revenue, session replay, UTM campaigns and AI crawler tracking. What it costs. Hosted, the free plan covers three thousand events a month. Or run the same open-source code on your own Cloudflare account. FlarePanel. The next step after Cloudflare Web Analytics.',
    ],
  },
  'how-flarepanel-runs-on-cloudflare': {
    youtubeId: 'StO5fPMMFWE',
    title:
      'Cloudflare Durable Objects use case: one SQLite database per project',
    description:
      'How FlarePanel gives every analytics project its own Durable Object with SQLite storage: the write path, alarms, reads and the trade-off.',
    uploadDate: '2026-12-07',
    duration: 'PT1M53S',
    transcript: [
      "Durable Objects, a real use case: how FlarePanel stores every analytics project in its own SQLite database. Each project gets its own Durable Object: a single instance with its own SQLite storage. Projects never share a database, so a busy site doesn't slow down a quiet one.",
      'What lives inside one object? Events are stored as compressed chunks, the source of truth. Daily totals and top lists sit right next to them. Live sessions are checkpointed, so they survive restarts. And bot hits are kept apart from analytics. The write path. The SDK batches events.',
      "The Worker checks the client, the schema and bots, adds the country, and hands the event to the project's object. The object commits in groups, every two hundred events or half a second, then answers. Alarms do the background work, with no cron job per project.",
      'Each object closes idle sessions, archives raw events to R2, and applies retention. Every reader asks the same object: reports, the API, the MCP server, the AI chat and live WebSockets. So every page agrees, and an idle dashboard costs nothing. The trade-off: one object is one writer.',
      'A single huge project hits that limit first. FlarePanel. Open-source analytics, built on Durable Objects.',
    ],
  },
  'openpanel-alternative-cloudflare': {
    youtubeId: 'dLi169sgFnc',
    title:
      'Can OpenPanel run on Cloudflare Workers? (Self-host it without servers)',
    description:
      'Why OpenPanel needs servers to self-host, and how FlarePanel, an open-source fork, runs the same product on Cloudflare Workers instead.',
    uploadDate: '2026-12-07',
    duration: 'PT1M47S',
    transcript: [
      "Can OpenPanel run on Cloudflare Workers? OpenPanel itself, no. But the same kind of analytics can. Self-hosting OpenPanel means Docker, with Postgres, ClickHouse, Redis and Redpanda, on a server with at least four gigabytes of memory. Workers are serverless: there's no ClickHouse, and no always-running process to host them.",
      "FlarePanel is an open-source fork of OpenPanel, rebuilt to run natively on Cloudflare. What replaces what? Durable Objects hold each project's events and sessions. D1 keeps accounts and projects. Queues run background jobs. R2 stores the raw archive and session replays.",
      'And Workers take in events and serve the API and dashboard. What you keep: realtime, funnels, retention, profiles and session replay, plus AI crawler tracking and an MCP server. To deploy it to your Cloudflare account, use the two buttons in the docs: the API first, then the dashboard.',
      'Cloudflare creates the database, bucket, queues and Durable Objects for you. Not on Cloudflare? The same code runs with Docker on one Linux server, or use FlarePanel Cloud, which has a free plan. FlarePanel. OpenPanel-style analytics, native on Cloudflare.',
    ],
  },
  'self-hosted-analytics-cloudflare-workers': {
    youtubeId: 'oXkeMixZ9WQ',
    title:
      'Self-host analytics on Cloudflare Workers: step-by-step (no servers)',
    description:
      'Deploying FlarePanel to a Cloudflare account with wrangler, from creating D1, Queues and R2 to the first event.',
    uploadDate: '2026-12-07',
    duration: 'PT1M55S',
    transcript: [
      "Let's deploy FlarePanel to Cloudflare: a real install, from start to first event. You need a Cloudflare account on the Workers Paid plan, Node.js to run wrangler, and about five minutes. The easy way is two buttons in the docs. The first deploys the API, the second the dashboard.",
      'Here we use the same build from the terminal, so you can see each piece. Create one D1 database for accounts and projects, two queues for background jobs, and one R2 bucket for the raw archive. Apply the database migrations, then deploy the API Worker. The Durable Objects are created with it.',
      "Tell the API its own address and the dashboard's, then add three random secrets. Deploy the dashboard Worker. The health check answers: ready. Open the dashboard and create the first account. Create a project: a name and the website it tracks. Add the snippet yourself, or paste one prompt into Claude Code or Cursor and let it install the SDK.",
      'The first events arrive, and the page turns green. Visitors, sessions, pages and sources, running on your own Cloudflare account. FlarePanel. The deploy guide is linked in the description.',
    ],
  },
};

export const postVideoThumb = (slug: string) => ({
  jpg: `/blog/videos/${slug}.jpg`,
  webp: `/blog/videos/${slug}.webp`,
  width: 1280,
  height: 720,
});
