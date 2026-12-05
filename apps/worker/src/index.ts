import { getEnv } from "@shop/core";
import { prisma } from "@shop/db";
import { buildJobs } from "./jobs";
import { log } from "./log";
import { every, type Loop } from "./loop";

const SHUTDOWN_TIMEOUT_MS = 10_000;

function main(): void {
  // Validates the environment once; the error names bad variables, never their values.
  const env = getEnv();

  const jobs = buildJobs(env.DEMO_AUTO_DELIVER);
  const loops: Loop[] = jobs.map((job) => every(job.name, job.ms, job.run));
  log.info("worker", `started: ${jobs.map((j) => `${j.name} (${j.ms / 1000}s)`).join(", ")}`);

  let shuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info("worker", `${signal} received, stopping`);

    for (const loop of loops) loop.stop();

    let timedOut = false;
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        timedOut = true;
        resolve();
      }, SHUTDOWN_TIMEOUT_MS);
    });
    await Promise.race([Promise.all(loops.map((l) => l.idle())), timeout]);
    clearTimeout(timer);
    if (timedOut) log.info("worker", "running jobs did not finish within 10s, exiting anyway");

    try {
      await prisma.$disconnect();
    } catch (err) {
      log.error("worker", err);
    }
    log.info("worker", "stopped");
    process.exit(0);
  };

  process.on("SIGINT", (s) => void shutdown(s));
  process.on("SIGTERM", (s) => void shutdown(s));
}

try {
  main();
} catch (err) {
  log.error("worker", err);
  process.exit(1);
}
