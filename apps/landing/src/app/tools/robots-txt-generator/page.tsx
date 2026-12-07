import type { Metadata } from 'next';
import Link from 'next/link';
import { RobotsTxtGenerator } from '@/components/tools/robots-txt-generator';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'AI robots.txt generator: block or allow AI crawlers',
  description:
    'Free robots.txt generator for AI crawlers: choose which of GPTBot, ClaudeBot, PerplexityBot and others may read your site, and copy a ready robots.txt.',
  path: '/tools/robots-txt-generator',
});

const FAQ = [
  {
    q: 'Should I block AI crawlers?',
    a: 'It depends on what you want. Blocking the training crawlers, such as GPTBot and ClaudeBot, keeps your pages out of future training data but does not remove you from AI answers. Blocking the AI search crawlers, such as OAI-SearchBot and PerplexityBot, keeps you out of their answers and the visits they send. Many sites block training and allow search, which is the default here.',
  },
  {
    q: 'Does this affect Google or Bing search?',
    a: 'No. The file keeps everything open to all other bots, including Googlebot and Bingbot. Google-Extended only controls whether Google may use your pages for its AI models; blocking it does not change Google Search.',
  },
  {
    q: 'What is the Content-Signal line?',
    a: 'An optional line, proposed by Cloudflare, that states how your content may be used: for search, as input to AI answers, and for AI training. Crawlers that do not know it ignore it. The generator sets it to match the crawlers you allow.',
  },
  {
    q: 'Do crawlers have to obey robots.txt?',
    a: 'No, it is a request. The large AI companies say their crawlers follow it, but the only way to know is to look at who actually fetches your pages, which is what FlarePanel’s AI crawler report shows.',
  },
];

export default function RobotsTxtGeneratorPage() {
  return (
    <ToolPage
      lede="Choose which AI crawlers may read your site and copy the robots.txt. Training, AI search and on-demand fetches are separate choices. Everything is built in your browser."
      path="/tools/robots-txt-generator"
      title="AI robots.txt generator"
    >
      <RobotsTxtGenerator />
      <ToolFaq faq={FAQ}>
        Our{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/blog/block-or-allow-ai-crawlers"
        >
          guide to blocking or allowing AI crawlers
        </Link>{' '}
        explains each crawler and what blocking it changes.
      </ToolFaq>
    </ToolPage>
  );
}
