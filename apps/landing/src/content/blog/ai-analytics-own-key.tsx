import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'ai-analytics-own-key',
  coverTitle: 'AI analytics on your own key',
  title: 'AI analytics on your own key: why FlarePanel does not resell AI',
  description:
    'Every AI feature in FlarePanel, from chat to insight summaries, runs on your own OpenAI or Anthropic API key. Here is what that means for cost, privacy and how the key is stored.',
  date: '2026-11-27',
  author: 'FlarePanel team',
  tags: ['Announcement', 'Privacy'],
};

export default function Post() {
  return (
    <>
      <p>
        Most analytics products that add AI do it the same way: a bundled
        allowance of “AI credits”, a markup on top of the model provider’s
        price, and a limit you hit at the worst moment. We chose the other way.
        Every AI feature in FlarePanel runs on{' '}
        <strong>your own OpenAI or Anthropic API key</strong>.
      </p>

      <h2>What runs on the key</h2>
      <ul>
        <li>
          <strong>Chat</strong>: the assistant that answers questions about your
          data, such as “which pages brought the most sign-ups last week?”
        </li>
        <li>
          <strong>Report drafts</strong>: describe a chart and get a report you
          can edit.
        </li>
        <li>
          <strong>AI filters</strong>: type a filter in plain language.
        </li>
        <li>
          <strong>Insight summaries</strong>: short explanations of what
          changed, in insights and the weekly email.
        </li>
        <li>
          <strong>AI answers</strong>: the daily check of whether ChatGPT and
          Claude name your brand. See{' '}
          <A href="/blog/ai-answer-visibility">this post</A>.
        </li>
      </ul>

      <h2>Why your own key</h2>
      <p>
        <strong>You pay the real price.</strong> Each chat message is a normal
        API call on your provider account, at their prices. FlarePanel adds no
        AI charge and has no monthly AI allowance to run out of. To cap your
        spend, set a monthly limit in your provider’s billing settings.
      </p>
      <p>
        <strong>You pick the model.</strong> Add one key per provider. With
        both, chat uses OpenAI by default and lets you pick any model from
        either provider.
      </p>
      <p>
        <strong>Our price stays about analytics.</strong> FlarePanel plans are
        priced by events, from $1 a month. AI would otherwise be the one cost we
        could not predict for you, and the one we would have to pad.
      </p>

      <h2>How the key is stored</h2>
      <ul>
        <li>
          Encrypted with AES-256-GCM before it is saved, in a table separate
          from your workspace details.
        </li>
        <li>
          Never shown again after saving: the dashboard only shows its last 4
          characters.
        </li>
        <li>
          Sent only to the provider’s own API, <code>api.openai.com</code> or{' '}
          <code>api.anthropic.com</code>.
        </li>
        <li>
          Removed when you press Remove, or when the workspace is deleted.
        </li>
      </ul>
      <p>
        FlarePanel checks a key with the provider before saving it, using a
        request that costs nothing. Only workspace admins can add, replace or
        remove a key.
      </p>
      <Callout>
        On flarepanel.dev only workspace keys pay for customer AI. If no key is
        set, AI features say so instead of quietly running on ours.
      </Callout>

      <h2>Self-hosting</h2>
      <p>
        On your own install you can also set one server key for every workspace
        (<code>OPENAI_API_KEY</code> or <code>ANTHROPIC_API_KEY</code>). A
        workspace’s own key still takes priority for its provider.
      </p>

      <h2>Add a key</h2>
      <p>
        Create a key with{' '}
        <A href="https://platform.openai.com/api-keys">OpenAI</A> or{' '}
        <A href="https://console.anthropic.com/settings/keys">Anthropic</A>,
        open <strong>Workspace settings → AI provider key</strong> in the
        dashboard, paste it and press <strong>Check and save</strong>. The full
        details are in{' '}
        <A href="https://docs.flarepanel.dev/features/ai-keys">the docs</A>.
      </p>
    </>
  );
}
