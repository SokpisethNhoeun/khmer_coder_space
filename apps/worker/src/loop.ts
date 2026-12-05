import { log } from "./log";

export type Loop = {
  /** Stop scheduling new ticks (a running tick finishes on its own). */
  stop: () => void;
  /** Resolves once no tick is running. */
  idle: () => Promise<void>;
};

/**
 * Run `fn` every `ms` milliseconds (first run immediately).
 * A tick is skipped while the previous run is still going; errors are logged as one line.
 */
export function every(name: string, ms: number, fn: () => Promise<unknown>): Loop {
  let running: Promise<void> | null = null;
  let stopped = false;

  const tick = (): void => {
    if (stopped || running) return;
    running = (async () => {
      try {
        await fn();
      } catch (err) {
        log.error(name, err);
      }
    })().finally(() => {
      running = null;
    });
  };

  const timer = setInterval(tick, ms);
  tick();

  return {
    stop() {
      stopped = true;
      clearInterval(timer);
    },
    idle() {
      return running ?? Promise.resolve();
    },
  };
}
