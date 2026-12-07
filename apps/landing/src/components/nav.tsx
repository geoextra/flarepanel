'use client';

import { Github, Menu, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Container, Logo } from './ui';
import githubStars from '@/lib/github-stars.json';
import { nav, site } from '@/lib/site';

const STARS = githubStars.stars;
const starsLabel = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
}).format(STARS);

export function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
        scrolled || open
          ? 'border-rule bg-ink/90 backdrop-blur-md'
          : 'border-transparent bg-ink'
      }`}
    >
      <Container className="flex h-[68px] items-center gap-6">
        <a aria-label="FlarePanel home" className="rounded-md" href="/">
          <Logo />
        </a>
        <nav aria-label="Main" className="ml-4 hidden lg:block">
          <ul className="flex gap-7 text-[14px] text-muted">
            {nav.map((item) => (
              <li key={item.label}>
                <a
                  className="transition-colors duration-200 hover:text-paper"
                  href={item.href}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <a
            aria-label={`Star FlarePanel on GitHub, ${STARS.toLocaleString('en-US')} stars`}
            className="group inline-flex h-9 items-stretch overflow-hidden rounded-lg border border-rule-strong text-[13.5px] transition-colors duration-200 hover:border-faint"
            href={site.github}
            rel="noopener"
          >
            <span className="flex items-center gap-2 pr-3 pl-2.5 text-soft transition-colors duration-200 group-hover:bg-raised group-hover:text-paper">
              <Github aria-hidden className="size-4" strokeWidth={1.9} />
              Star
            </span>
            <span className="flex items-center gap-1.5 border-rule-strong border-l px-2.5 text-paper tabular-nums transition-colors duration-200 group-hover:border-faint">
              <Star
                aria-hidden
                className="size-3.5 text-muted transition-colors duration-200 group-hover:fill-ember group-hover:text-ember"
                strokeWidth={2}
              />
              {starsLabel}
            </span>
          </a>
          <span aria-hidden className="mx-2 h-5 w-px bg-rule" />
          <a
            className="px-2 text-[14px] text-muted transition-colors hover:text-paper"
            href={site.signIn}
          >
            Sign in
          </a>
          <a
            className="ml-2 inline-flex h-9 items-center rounded-lg bg-paper px-3.5 font-medium text-[14px] text-ink transition-colors hover:bg-paper-hover"
            href={site.signUp}
          >
            Start free
          </a>
        </div>
        <button
          aria-controls="mobile-menu"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="-mr-2 ml-auto grid size-10 place-items-center rounded-lg text-soft hover:bg-raised lg:hidden"
          onClick={() => setOpen((value) => !value)}
          type="button"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </Container>
      {open ? (
        <div className="border-rule border-t lg:hidden" id="mobile-menu">
          <Container className="grid gap-1 py-4">
            {nav.map((item) => (
              <a
                className="rounded-lg px-2 py-3 text-[17px] text-soft hover:bg-raised"
                href={item.href}
                key={item.label}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              className="rounded-lg px-2 py-3 text-[17px] text-soft hover:bg-raised"
              href={site.github}
              rel="noopener"
            >
              <span className="flex items-center justify-between">
                GitHub
                <span className="inline-flex items-center gap-1.5 text-[15px] text-muted tabular-nums">
                  <Star aria-hidden className="size-4" />
                  {starsLabel}
                </span>
              </span>
            </a>
            <div className="mt-3 grid grid-cols-2 gap-2 border-rule border-t pt-4">
              <a
                className="inline-flex h-11 items-center justify-center rounded-[9px] border border-rule-strong text-[15px] text-paper hover:bg-raised"
                href={site.signIn}
              >
                Sign in
              </a>
              <a
                className="inline-flex h-11 items-center justify-center rounded-[9px] bg-paper font-medium text-[15px] text-ink hover:bg-paper-hover"
                href={site.signUp}
              >
                Start free
              </a>
            </div>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
