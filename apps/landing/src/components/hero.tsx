import Link from 'next/link';
import { HeroStage } from './product/hero-stage';
import { Container, LiveDemoLink, StartFreeButton } from './ui';

const TERMS = ['3,000 free events a month', 'No card', 'Open source'];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative">
      <Container className="pt-12 sm:pt-16 lg:pt-[72px]">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end lg:gap-14 xl:grid-cols-[minmax(0,1fr)_420px]">
          <h1
            className="display max-w-[14ch] text-[44px] sm:text-[60px] lg:text-[74px] lg:leading-[0.97]"
            id="hero-title"
          >
            Open-source analytics that sees AI&nbsp;crawlers&nbsp;too.
          </h1>
          <div className="lg:pb-2">
            <p className="max-w-[50ch] text-[16px] text-muted leading-[1.6] sm:text-[17px]">
              Traffic, events, funnels, session replay and Web Vitals, plus what
              script-based analytics cannot see: the AI crawlers reading your
              pages, and whether ChatGPT and Claude name you in their answers.
              Native to Cloudflare, hosted by us or on your own account.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <StartFreeButton />
              <Link
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-[9px] border border-rule-strong px-[18px] font-medium text-[15px] text-paper transition-colors duration-200 hover:border-faint hover:bg-raised"
                href="/features"
              >
                See all features
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px] text-faint">
              {TERMS.map((item) => (
                <li className="flex items-center gap-2" key={item}>
                  <span
                    aria-hidden
                    className="size-1 rounded-full bg-rule-strong"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <LiveDemoLink className="mt-3" />
          </div>
        </div>
      </Container>
      <Container className="relative mt-12 sm:mt-14 lg:mt-16">
        <HeroStage />
      </Container>
    </section>
  );
}
