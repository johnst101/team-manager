import { rsvpPromptService, scheduleService } from "../container";
import { ValidationError } from "../domain/errors";

const globalForScheduler = globalThis as unknown as {
  __teamManagerSchedulerStarted?: boolean;
};

function positiveNumberFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

async function runScheduledJobs(): Promise<void> {
  if (process.env.LEAGUE_ICS_URL?.trim()) {
    try {
      const result = await scheduleService.syncFeed();
      if (result.created > 0 || result.updated > 0) {
        console.log(
          `[scheduler] calendar sync: ${result.matched} matched, ${result.created} new, ${result.updated} updated`,
        );
      }
    } catch (error) {
      if (error instanceof ValidationError) {
        console.warn(`[scheduler] calendar sync skipped: ${error.message}`);
      } else {
        console.error("[scheduler] calendar sync failed", error);
      }
    }
  }

  try {
    const promptDays = positiveNumberFromEnv("RSVP_PROMPT_DAYS", 4);
    const result = await rsvpPromptService.sendDuePrompts(promptDays);
    if (result.sent > 0) {
      console.log(`[scheduler] sent ${result.sent} RSVP prompt(s)`);
    }
  } catch (error) {
    console.error("[scheduler] RSVP prompt job failed", error);
  }
}

/**
 * Starts the in-process scheduler (idempotent per server process).
 * Runs once at startup, then every SYNC_INTERVAL_MINUTES (default 30).
 */
export function startScheduler(): void {
  if (globalForScheduler.__teamManagerSchedulerStarted) return;
  globalForScheduler.__teamManagerSchedulerStarted = true;

  const intervalMinutes = positiveNumberFromEnv("SYNC_INTERVAL_MINUTES", 30);
  void runScheduledJobs();

  const timer = setInterval(
    () => void runScheduledJobs(),
    intervalMinutes * 60 * 1000,
  );
  timer.unref?.();
}
