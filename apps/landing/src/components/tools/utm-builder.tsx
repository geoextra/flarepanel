'use client';

import { useState } from 'react';
import { FIELD_CLASS, OutputBox, ToolCta } from './output-box';

type Field =
  | 'utm_source'
  | 'utm_medium'
  | 'utm_campaign'
  | 'utm_term'
  | 'utm_content';

const FIELDS: {
  id: Field;
  label: string;
  hint: string;
  placeholder: string;
  required?: boolean;
}[] = [
  {
    id: 'utm_source',
    label: 'Source',
    hint: 'Where the link is: newsletter, x, linkedin, google.',
    placeholder: 'newsletter',
    required: true,
  },
  {
    id: 'utm_medium',
    label: 'Medium',
    hint: 'What kind of link: email, social, cpc, referral.',
    placeholder: 'email',
    required: true,
  },
  {
    id: 'utm_campaign',
    label: 'Campaign',
    hint: 'Which campaign or launch it belongs to.',
    placeholder: 'spring-launch',
    required: true,
  },
  {
    id: 'utm_term',
    label: 'Term',
    hint: 'Optional. The paid search keyword.',
    placeholder: 'web analytics',
  },
  {
    id: 'utm_content',
    label: 'Content',
    hint: 'Optional. Tells apart links in the same post or email.',
    placeholder: 'header-button',
  },
];

const PRESETS: { label: string; source: string; medium: string }[] = [
  { label: 'Newsletter', source: 'newsletter', medium: 'email' },
  { label: 'X', source: 'x', medium: 'social' },
  { label: 'LinkedIn', source: 'linkedin', medium: 'social' },
  { label: 'Reddit', source: 'reddit', medium: 'social' },
  { label: 'Google Ads', source: 'google', medium: 'cpc' },
  { label: 'Product Hunt', source: 'producthunt', medium: 'referral' },
];

/** Lowercase, and spaces to hyphens, so one campaign is not counted twice. */
export function tidy(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '-');
}

export function buildUtmUrl(
  base: string,
  values: Partial<Record<Field, string>>,
  clean: boolean
): string | null {
  const trimmed = base.trim();
  if (!trimmed) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
  } catch {
    return null;
  }
  for (const { id } of FIELDS) {
    const raw = values[id] ?? '';
    const value = clean ? tidy(raw) : raw.trim();
    if (value) {
      url.searchParams.set(id, value);
    } else {
      url.searchParams.delete(id);
    }
  }
  return url.toString();
}

export function UtmBuilder() {
  const [base, setBase] = useState('');
  const [values, setValues] = useState<Partial<Record<Field, string>>>({});
  const [clean, setClean] = useState(true);

  const link = buildUtmUrl(base, values, clean);
  const missing = FIELDS.filter((f) => f.required && !values[f.id]?.trim());
  const mixedCase =
    !clean && Object.values(values).some((v) => v && v !== v.toLowerCase());

  return (
    <div className="grid max-w-[1040px] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-5">
        <div>
          <label
            className="font-medium text-[15px] text-paper"
            htmlFor="utm-url"
          >
            Page address
          </label>
          <input
            autoCapitalize="off"
            className={`${FIELD_CLASS} mt-2`}
            id="utm-url"
            inputMode="url"
            onChange={(e) => setBase(e.target.value)}
            placeholder="https://example.com/pricing"
            spellCheck={false}
            value={base}
          />
        </div>

        <fieldset>
          <legend className="font-medium text-[15px] text-paper">
            Quick fill
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                className="h-9 rounded-lg border border-rule px-3 text-[13.5px] text-muted transition-colors hover:border-rule-strong hover:text-paper"
                key={p.label}
                onClick={() =>
                  setValues((v) => ({
                    ...v,
                    utm_source: p.source,
                    utm_medium: p.medium,
                  }))
                }
                type="button"
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>

        {FIELDS.map((f) => (
          <div key={f.id}>
            <label
              className="flex items-baseline justify-between gap-3"
              htmlFor={f.id}
            >
              <span className="font-medium text-[15px] text-paper">
                {f.label}{' '}
                <span className="font-mono font-normal text-[13px] text-faint">
                  {f.id}
                </span>
              </span>
              {f.required ? (
                <span className="text-[12.5px] text-faint">required</span>
              ) : null}
            </label>
            <input
              autoCapitalize="off"
              className={`${FIELD_CLASS} mt-2`}
              id={f.id}
              onChange={(e) =>
                setValues((v) => ({ ...v, [f.id]: e.target.value }))
              }
              placeholder={f.placeholder}
              spellCheck={false}
              value={values[f.id] ?? ''}
            />
            <p className="mt-1 text-[13px] text-faint">{f.hint}</p>
          </div>
        ))}

        <label className="flex cursor-pointer items-start gap-3 text-[14.5px] text-muted leading-[1.55]">
          <input
            checked={clean}
            className="mt-1 size-4 accent-[var(--color-up)]"
            onChange={(e) => setClean(e.target.checked)}
            type="checkbox"
          />
          <span>
            Lowercase the values and turn spaces into hyphens, so “Newsletter”
            and “newsletter” are not counted as two sources.
          </span>
        </label>
      </div>

      <div className="grid content-start gap-5 lg:sticky lg:top-24">
        <OutputBox
          label="Campaign link"
          rows={5}
          value={
            link ??
            (base.trim()
              ? 'That page address is not valid.'
              : 'Enter a page address.')
          }
        />
        <div aria-live="polite" className="grid gap-1.5 text-[14px] text-muted">
          {missing.length ? (
            <p>
              Still empty:{' '}
              {missing.map((f) => f.label.toLowerCase()).join(', ')}. Most
              reports group links by these three.
            </p>
          ) : null}
          {mixedCase ? (
            <p>
              Some values have capitals. Analytics tools count “X” and “x” as
              different sources.
            </p>
          ) : null}
        </div>
        <p className="text-[14.5px] text-muted leading-[1.6]">
          The link is built in your browser; nothing is sent anywhere. Existing
          parameters on the address are kept.
        </p>
        <ToolCta
          body="FlarePanel reports visits by UTM source, medium and campaign out of the box, next to your funnels and revenue. No cookies, free up to 3,000 events a month."
          title="See what each campaign brings in"
        />
      </div>
    </div>
  );
}
