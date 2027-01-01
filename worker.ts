import type {
  ExecutionContext,
  ScheduledController,
} from "@cloudflare/workers-types";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the file only exists after a build
// @ts-ignore
import { default as handler } from "./.open-next/worker.js";

// Keep in sync with triggers.crons in wrangler.jsonc.
const CRON_ROUTES: Record<string, string> = {
  "0 22 * * *": "/api/cron/collect",
  "0 23 * * *": "/api/cron/analyze",
};

const worker = {
  fetch: handler.fetch,

  async scheduled(
    controller: ScheduledController,
    env: CloudflareEnv,
    ctx: ExecutionContext
  ) {
    const path = CRON_ROUTES[controller.cron];
    if (!path) throw new Error(`No route for cron "${controller.cron}"`);

    const res: Response = await handler.fetch(
      new Request(`https://cron.internal${path}`, {
        headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
      }),
      env,
      ctx
    );
    const body = await res.text();
    // Throwing marks the run as failed in the Cloudflare dashboard.
    if (!res.ok) throw new Error(`${path} returned ${res.status}: ${body}`);
    console.log(`[cron] ${path}: ${body}`);
  },
};

export default worker;
