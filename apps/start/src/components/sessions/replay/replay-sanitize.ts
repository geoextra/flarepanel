// A recording is what a browser sent to the public tracking endpoint, so it
// is untrusted: anyone who knows a project's client id can send one. rrweb's
// player rebuilds it as live DOM in an iframe on the dashboard's origin, and
// leans on the iframe's sandbox to keep that inert. Drawing recorded canvas
// frames needs scripts allowed in that sandbox (`UNSAFE_replayCanvas`), which
// leaves nothing between a crafted recording and the viewer's session.
//
// So nothing reaches the player unless it went through here:
// - elements lose what can run script: `<script>` in any letter case (rrweb
//   only maps the lower-case name), `on…` attributes, `srcdoc`, `javascript:`;
// - every page of the recording gets a policy that allows no script at all,
//   the second line of defence should rrweb grow another way to build one;
// - a canvas event is kept only when it is a picture as the SDK's
//   `recordCanvas` takes them. Anything else is dropped: rrweb turns recorded
//   canvas arguments into `new window[name](…)` in the dashboard's own window.

import type { ReplayRecordEvent } from './replay-utils';

// rrweb's numeric enums (EventType, IncrementalSource, NodeType, CanvasContext).
const EVENT_FULL_SNAPSHOT = 2;
const EVENT_INCREMENTAL = 3;
const SOURCE_MUTATION = 0;
const SOURCE_CANVAS_MUTATION = 9;
const NODE_ELEMENT = 2;
const CANVAS_2D = 0;

// rrweb renames the `content` of a recorded policy to switch it off, and
// matches `http-equiv` by exact case to find one. Lower case is the same
// policy to a browser and passes.
const POLICY_HTTP_EQUIV = 'content-security-policy';
const POLICY = "script-src 'none'";
// Ids are the recorder's counter from 1; these cannot meet one.
const POLICY_NODE_ID = Number.MAX_SAFE_INTEGER;
const HEAD_NODE_ID = Number.MAX_SAFE_INTEGER - 1;

// A browser drops tabs and line breaks inside a URL and whitespace before it.
const SCRIPT_URL = new RegExp(
  Array.from('javascript:').join(String.raw`[\u0000- ]*`),
  'i'
);
// rrweb's own attributes: a stylesheet's text and inlined images, large and
// never a URL the browser follows.
const RRWEB_ATTRIBUTE = /^(rr_|_csstext$)/;

const FRAME_COMMANDS = new Set(['clearRect', 'drawImage']);
const FRAME_IMAGE_TYPE = /^image\/(webp|png|jpeg)$/;

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function childrenOf(node: Json): unknown[] {
  return Array.isArray(node.childNodes) ? node.childNodes : [];
}

function tagOf(node: unknown): string | null {
  return isRecord(node) &&
    node.type === NODE_ELEMENT &&
    typeof node.tagName === 'string'
    ? node.tagName.toLowerCase()
    : null;
}

function isUnsafeAttribute(name: string, value: unknown): boolean {
  const lower = name.toLowerCase();
  if (lower.startsWith('on') || lower === 'srcdoc') {
    return true;
  }
  if (RRWEB_ATTRIBUTE.test(lower)) {
    return false;
  }
  return typeof value === 'string' && SCRIPT_URL.test(value);
}

function sanitizeAttributes(attributes: unknown): void {
  if (!isRecord(attributes)) {
    return;
  }
  for (const name of Object.keys(attributes)) {
    if (isUnsafeAttribute(name, attributes[name])) {
      delete attributes[name];
    }
  }
}

function sanitizeTree(root: unknown): void {
  const pending: unknown[] = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    if (!isRecord(node)) {
      continue;
    }
    if (node.type === NODE_ELEMENT) {
      if (typeof node.tagName !== 'string') {
        node.tagName = 'div';
      } else if (node.tagName.toLowerCase() === 'script') {
        node.tagName = 'noscript';
      }
      if (isRecord(node.attributes)) {
        sanitizeAttributes(node.attributes);
      } else {
        node.attributes = {};
      }
    }
    for (const child of childrenOf(node)) {
      pending.push(child);
    }
  }
}

function policyNode(): Json {
  return {
    type: NODE_ELEMENT,
    tagName: 'meta',
    attributes: { 'http-equiv': POLICY_HTTP_EQUIV, content: POLICY },
    childNodes: [],
    id: POLICY_NODE_ID,
  };
}

/** The policy only counts in a `<head>`, and first in it covers the rest. */
function forbidScripts(document: unknown): void {
  if (!isRecord(document)) {
    return;
  }
  const html = childrenOf(document).find((node) => tagOf(node) === 'html');
  if (!isRecord(html)) {
    return;
  }
  if (!Array.isArray(html.childNodes)) {
    html.childNodes = [];
  }
  const htmlChildren = html.childNodes as unknown[];
  let head = htmlChildren.find((node) => tagOf(node) === 'head');
  if (!isRecord(head)) {
    head = {
      type: NODE_ELEMENT,
      tagName: 'head',
      attributes: {},
      childNodes: [],
      id: HEAD_NODE_ID,
    };
    htmlChildren.unshift(head);
  }
  const container = head as Json;
  if (!Array.isArray(container.childNodes)) {
    container.childNodes = [];
  }
  const headChildren = container.childNodes as unknown[];
  const first = headChildren[0];
  if (isRecord(first) && first.id === POLICY_NODE_ID) {
    return;
  }
  headChildren.unshift(policyNode());
}

function sanitizeMutation(data: Json): void {
  if (Array.isArray(data.adds)) {
    for (const add of data.adds) {
      if (isRecord(add)) {
        sanitizeTree(add.node);
      }
    }
  }
  if (Array.isArray(data.attributes)) {
    for (const change of data.attributes) {
      if (isRecord(change)) {
        sanitizeAttributes(change.attributes);
      }
    }
  }
}

// rrweb reads these keys before the ones a picture has, and builds a variable
// lookup or a constructor call from them.
function hasCallKeys(arg: Json): boolean {
  return 'index' in arg || 'args' in arg;
}

function isBytes(arg: unknown): boolean {
  return (
    isRecord(arg) &&
    arg.rr_type === 'ArrayBuffer' &&
    typeof arg.base64 === 'string' &&
    !hasCallKeys(arg)
  );
}

function isImageFile(arg: unknown): boolean {
  return (
    isRecord(arg) &&
    arg.rr_type === 'Blob' &&
    typeof arg.type === 'string' &&
    FRAME_IMAGE_TYPE.test(arg.type) &&
    Array.isArray(arg.data) &&
    arg.data.every(isBytes) &&
    !hasCallKeys(arg)
  );
}

function isPicture(arg: unknown): boolean {
  return (
    isRecord(arg) &&
    arg.rr_type === 'ImageBitmap' &&
    Array.isArray(arg.args) &&
    arg.args.length === 1 &&
    isImageFile(arg.args[0]) &&
    !('index' in arg)
  );
}

function isFrameCommand(command: unknown): boolean {
  return (
    isRecord(command) &&
    typeof command.property === 'string' &&
    FRAME_COMMANDS.has(command.property) &&
    !command.setter &&
    Array.isArray(command.args) &&
    command.args.every((arg) => typeof arg === 'number' || isPicture(arg))
  );
}

/** A picture of a 2D canvas: clear it, draw the image. Nothing else. */
function isCanvasFrame(data: Json): boolean {
  const commands = 'commands' in data ? data.commands : [data];
  return (
    data.type === CANVAS_2D &&
    Array.isArray(commands) &&
    commands.every(isFrameCommand)
  );
}

/**
 * The event, safe to hand to the player, or `null` when it has to be left
 * out. Changes the event in place: a recording is tens of megabytes of
 * pictures, and doing it twice changes nothing more.
 */
export function sanitizeReplayEvent(
  event: ReplayRecordEvent
): ReplayRecordEvent | null {
  const data = event.data;
  if (event.type === EVENT_FULL_SNAPSHOT) {
    if (!isRecord(data)) {
      return null;
    }
    sanitizeTree(data.node);
    forbidScripts(data.node);
    return event;
  }
  if (event.type !== EVENT_INCREMENTAL) {
    return event;
  }
  if (!isRecord(data)) {
    return null;
  }
  if (data.source === SOURCE_MUTATION) {
    sanitizeMutation(data);
  }
  if (data.source === SOURCE_CANVAS_MUTATION && !isCanvasFrame(data)) {
    return null;
  }
  return event;
}

export function sanitizeReplayEvents(
  events: ReplayRecordEvent[]
): ReplayRecordEvent[] {
  const safe: ReplayRecordEvent[] = [];
  for (const event of events) {
    const kept = sanitizeReplayEvent(event);
    if (kept) {
      safe.push(kept);
    }
  }
  return safe;
}
