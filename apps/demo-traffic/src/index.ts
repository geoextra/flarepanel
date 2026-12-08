// The public demo's live traffic (see wrangler.jsonc). The entry module only
// exports the handler: the Workers runtime rejects any other export here.

import { type Env, runDemoTraffic } from './run';

export default {
  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    const run = await runDemoTraffic(env, controller.scheduledTime);
    console.log(
      JSON.stringify({
        message: 'demo traffic',
        from: run.window?.from.toISOString() ?? null,
        until: run.window?.until.toISOString() ?? null,
        projects: run.projects,
      })
    );
  },
} satisfies ExportedHandler<Env>;
