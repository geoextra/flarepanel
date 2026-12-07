'use client';

// A generated file or snippet with Copy (and optional Download) buttons.

import { ArrowRight, Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { site } from '@/lib/site';

export function OutputBox({
  label,
  value,
  filename,
  onChange,
  rows = 14,
}: {
  label: string;
  value: string;
  /** Shows a Download button that saves the text under this name. */
  filename?: string;
  /** Makes the text editable. */
  onChange?: (value: string) => void;
  rows?: number;
}) {
  const [copied, setCopied] = useState(false);
  const id = `out-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const blob = new Blob([value], { type: 'text/plain;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename ?? 'file.txt';
    a.click();
    URL.revokeObjectURL(href);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-rule bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-rule border-b px-4 py-2.5">
        <label className="font-mono text-[13px] text-muted" htmlFor={id}>
          {label}
        </label>
        <div className="flex gap-2">
          {filename ? (
            <button
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule bg-raised px-2.5 text-[13px] text-muted transition-colors hover:text-paper"
              onClick={download}
              type="button"
            >
              <Download aria-hidden className="size-3.5" />
              Download
            </button>
          ) : null}
          <button
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rule bg-raised px-2.5 text-[13px] text-muted transition-colors hover:text-paper"
            onClick={copy}
            type="button"
          >
            {copied ? (
              <Check aria-hidden className="size-3.5 text-up" />
            ) : (
              <Copy aria-hidden className="size-3.5" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <textarea
        className="block w-full resize-y bg-transparent px-4 py-3 font-mono text-[13.5px] text-paper leading-[1.7] focus-visible:outline-2 focus-visible:outline-flare"
        id={id}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        readOnly={!onChange}
        rows={rows}
        spellCheck={false}
        value={value}
      />
    </div>
  );
}

/** Shared form styles for the tools. */
export const FIELD_CLASS =
  'h-12 w-full rounded-[10px] border border-rule-strong bg-panel px-4 font-mono text-[15px] text-paper placeholder:text-faint focus-visible:outline-2 focus-visible:outline-flare';

export const BUTTON_CLASS =
  'h-12 rounded-[10px] bg-paper px-5 font-medium text-[15px] text-ink transition-colors hover:bg-paper-hover disabled:opacity-60';

/** The sign-up card at the end of a tool's result. */
export function ToolCta({ title, body }: { title: string; body: string }) {
  return (
    <a
      className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-chart-ember/40 bg-panel p-6 transition-colors hover:border-chart-ember"
      href={site.signUp}
    >
      <div className="max-w-[60ch]">
        <div className="font-semibold text-[18px] text-paper">{title}</div>
        <p className="mt-1.5 text-[15px] text-muted leading-[1.6]">{body}</p>
      </div>
      <span className="flex items-center gap-2 font-medium text-[15px] text-paper">
        Start free
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </span>
    </a>
  );
}

export function ErrorNote({ children }: { children: string }) {
  return (
    <p className="rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-3 text-[15px] text-soft">
      {children}
    </p>
  );
}
