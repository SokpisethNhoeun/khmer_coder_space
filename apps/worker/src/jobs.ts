import { expireStale, processDemoDeliveries, sendPendingEmails } from "@shop/core";
import { log } from "./log";

export type Job = { name: string; ms: number; run: () => Promise<void> };

/** Max emails claimed per tick (each row gets at most 5 attempts — enforced in @shop/core). */
const EMAIL_BATCH = 20;

/** Log only when the job actually did something, to keep the console quiet. */
function counted(name: string, label: string, fn: () => Promise<number>): () => Promise<void> {
  return async () => {
    const n = await fn();
    if (n > 0) log.info(name, `${n} ${label}`);
  };
}

/** §7.1 job list. Demo deliveries run only when DEMO_AUTO_DELIVER is on. */
export function buildJobs(demoAutoDeliver: boolean): Job[] {
  const jobs: Job[] = [];
  if (demoAutoDeliver) {
    jobs.push({
      name: "demo-deliveries",
      ms: 3_000,
      run: counted("demo-deliveries", "order(s) processed", processDemoDeliveries),
    });
  }
  jobs.push(
    { name: "expire-stale", ms: 30_000, run: counted("expire-stale", "payment(s) expired", expireStale) },
    {
      name: "send-emails",
      ms: 5_000,
      run: counted("send-emails", "email(s) sent", () => sendPendingEmails(EMAIL_BATCH)),
    },
  );
  return jobs;
}
