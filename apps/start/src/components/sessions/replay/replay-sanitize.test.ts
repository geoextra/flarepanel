import { describe, expect, it } from 'vitest';
import { sanitizeReplayEvent, sanitizeReplayEvents } from './replay-sanitize';
import type { ReplayRecordEvent } from './replay-utils';

const ELEMENT = 2;
const TEXT = 3;

interface Node {
  type: number;
  id: number;
  tagName?: string;
  attributes?: Record<string, unknown>;
  childNodes?: Node[];
  textContent?: string;
}

let nextId = 1;
function element(
  tagName: string,
  attributes: Record<string, unknown> = {},
  childNodes: Node[] = []
): Node {
  return { type: ELEMENT, id: nextId++, tagName, attributes, childNodes };
}

function snapshot(...body: Node[]): ReplayRecordEvent {
  const document: Node = {
    type: 0,
    id: nextId++,
    childNodes: [
      element('html', {}, [element('head'), element('body', {}, body)]),
    ],
  };
  return { type: 2, timestamp: 1, data: { node: document } };
}

function bodyOf(event: ReplayRecordEvent): Node[] {
  const document = (event.data as { node: Node }).node;
  const html = document.childNodes?.[0];
  return html?.childNodes?.find((n) => n.tagName === 'body')?.childNodes ?? [];
}

function headOf(event: ReplayRecordEvent): Node[] {
  const document = (event.data as { node: Node }).node;
  const html = document.childNodes?.[0];
  return html?.childNodes?.find((n) => n.tagName === 'head')?.childNodes ?? [];
}

function frame(type = 'image/webp') {
  return {
    rr_type: 'ImageBitmap',
    args: [
      { rr_type: 'Blob', type, data: [{ rr_type: 'ArrayBuffer', base64: '' }] },
    ],
  };
}

function canvasEvent(data: Record<string, unknown>): ReplayRecordEvent {
  return { type: 3, timestamp: 2, data: { source: 9, id: 7, ...data } };
}

describe('a recorded page', () => {
  it('keeps what only shows', () => {
    const event = snapshot(
      element('a', { href: 'https://example.com/a', class: 'link' }),
      element('img', { src: 'data:image/png;base64,AAAA', rr_dataURL: 'x' })
    );
    const [link, image] = bodyOf(sanitizeReplayEvent(event) as never);

    expect(link?.attributes).toEqual({
      href: 'https://example.com/a',
      class: 'link',
    });
    expect(image?.attributes).toEqual({
      src: 'data:image/png;base64,AAAA',
      rr_dataURL: 'x',
    });
  });

  it('loses event handlers, whatever their case', () => {
    const event = snapshot(
      element('img', { src: 'x', onerror: 'steal()', ONLOAD: 'steal()' }),
      element('svg', { onbegin: 'steal()', width: '10' })
    );
    const [image, svg] = bodyOf(sanitizeReplayEvent(event) as never);

    expect(image?.attributes).toEqual({ src: 'x' });
    expect(svg?.attributes).toEqual({ width: '10' });
  });

  it('loses script elements rrweb would let through', () => {
    const event = snapshot(
      element('SCRIPT', {}, [
        { type: TEXT, id: nextId++, textContent: 'steal()' },
      ]),
      element('ScRiPt', { src: 'https://evil.example/x.js' })
    );
    const tags = bodyOf(sanitizeReplayEvent(event) as never).map(
      (node) => node.tagName
    );

    expect(tags).toEqual(['noscript', 'noscript']);
  });

  it('loses script URLs and inline documents', () => {
    const event = snapshot(
      element('a', { href: ' java\nscript:steal()' }),
      element('iframe', { srcdoc: '<script>steal()</script>', width: '1' }),
      element('form', { action: 'JAVASCRIPT:steal()' })
    );
    const [link, iframe, form] = bodyOf(sanitizeReplayEvent(event) as never);

    expect(link?.attributes).toEqual({});
    expect(iframe?.attributes).toEqual({ width: '1' });
    expect(form?.attributes).toEqual({});
  });

  it('starts with a policy that allows no script, once', () => {
    const event = snapshot(element('p'));
    sanitizeReplayEvent(event);
    sanitizeReplayEvent(event);
    const metas = headOf(event).filter((node) => node.tagName === 'meta');

    expect(metas).toHaveLength(1);
    expect(headOf(event)[0]).toBe(metas[0]);
    expect(metas[0]?.attributes).toEqual({
      'http-equiv': 'content-security-policy',
      content: "script-src 'none'",
    });
  });

  it('gets a head for the policy when it has none', () => {
    const document: Node = {
      type: 0,
      id: nextId++,
      childNodes: [element('HTML', {}, [element('body')])],
    };
    sanitizeReplayEvent({ type: 2, timestamp: 1, data: { node: document } });
    const [head] = document.childNodes?.[0]?.childNodes ?? [];

    expect(head?.tagName).toBe('head');
    expect(head?.childNodes?.[0]?.tagName).toBe('meta');
  });
});

describe('a recorded change to the page', () => {
  it('is cleaned like the page itself', () => {
    const event: ReplayRecordEvent = {
      type: 3,
      timestamp: 2,
      data: {
        source: 0,
        adds: [
          {
            parentId: 1,
            nextId: null,
            node: element('div', {}, [element('img', { onerror: 'steal()' })]),
          },
        ],
        attributes: [
          { id: 3, attributes: { onclick: 'steal()', class: 'open' } },
          { id: 4, attributes: { href: 'javascript:steal()', title: null } },
        ],
        texts: [],
        removes: [],
      },
    };
    const data = sanitizeReplayEvent(event)?.data as {
      adds: { node: Node }[];
      attributes: { attributes: Record<string, unknown> }[];
    };

    expect(data.adds[0]?.node.childNodes?.[0]?.attributes).toEqual({});
    expect(data.attributes[0]?.attributes).toEqual({ class: 'open' });
    expect(data.attributes[1]?.attributes).toEqual({ title: null });
  });
});

describe('a recorded canvas event', () => {
  it('is kept when it is a picture of the canvas', () => {
    const event = canvasEvent({
      type: 0,
      commands: [
        { property: 'clearRect', args: [0, 0, 300, 150] },
        { property: 'drawImage', args: [frame(), 0, 0, 300, 150] },
      ],
    });

    expect(sanitizeReplayEvent(event)).toBe(event);
  });

  it('is dropped when it would call a constructor in the dashboard', () => {
    const run = {
      rr_type: 'Promise',
      args: [{ rr_type: 'Function', args: ['steal()'] }],
    };
    const event = canvasEvent({
      type: 0,
      commands: [{ property: 'drawImage', args: [run, 0, 0] }],
    });

    expect(sanitizeReplayEvent(event)).toBeNull();
  });

  it('is dropped when a picture hides a constructor call', () => {
    const picture = frame();
    Object.assign(picture.args[0] as object, { args: ['steal()'] });
    const event = canvasEvent({
      type: 0,
      commands: [{ property: 'drawImage', args: [picture, 0, 0] }],
    });

    expect(sanitizeReplayEvent(event)).toBeNull();
  });

  it('is dropped for anything but drawing a picture', () => {
    const cases = [
      {
        type: 0,
        commands: [{ property: 'fillStyle', args: ['red'], setter: true }],
      },
      { type: 0, commands: [{ property: 'constructor', args: [] }] },
      { type: 1, commands: [{ property: 'clear', args: [16_384] }] },
      { type: 0, property: 'fillRect', args: [0, 0, 1, 1] },
      {
        type: 0,
        commands: [
          { property: 'drawImage', args: [frame('image/svg+xml'), 0, 0] },
        ],
      },
      { type: 0, commands: 'drawImage' },
    ];
    for (const data of cases) {
      expect(sanitizeReplayEvent(canvasEvent(data))).toBeNull();
    }
  });
});

describe('a recording', () => {
  it('keeps its other events and their order', () => {
    const meta: ReplayRecordEvent = { type: 4, timestamp: 0, data: {} };
    const page = snapshot(element('p'));
    const bad = canvasEvent({ type: 2, commands: [] });
    const move: ReplayRecordEvent = {
      type: 3,
      timestamp: 3,
      data: { source: 1, positions: [] },
    };

    expect(sanitizeReplayEvents([meta, page, bad, move])).toEqual([
      meta,
      page,
      move,
    ]);
  });
});
