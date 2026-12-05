// Custom Cloudflare Worker entry: OpenNext fetch + monthly cron.
// `.open-next/worker.js` is generated at build time by opennextjs-cloudflare.

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore generated at build time
import { default as handler } from "./.open-next/worker.js";

type WorkerEnv = {
  AUTH_URL?: string;
  CRON_SECRET?: string;
  ASSETS?: Fetcher;
};

const worker = {
  fetch: handler.fetch,

  /**
   * Invoke OpenNext in-process so scheduled requests never reach the public edge.
   */
  async scheduled(
    _controller: ScheduledController,
    env: WorkerEnv,
    ctx: ExecutionContext
  ) {
    const baseUrl = env.AUTH_URL;
    const secret = env.CRON_SECRET;

    if (!baseUrl || !secret) {
      throw new Error("[scheduled] Missing AUTH_URL or CRON_SECRET");
    }

    const url = `${baseUrl.replace(/\/$/, "")}/api/cron/monthly-transfer`;

    const response: Response = await handler.fetch(new Request(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
        },
    }), env, ctx);
    const summary = await response.json();
    console.log(JSON.stringify({ event: "monthly-transfer", status: response.status, summary }));
    if (!response.ok) throw new Error(`Monthly transfer failed (${response.status})`);
  },
};

export default worker;
