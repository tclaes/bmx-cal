// Pure helpers for send-push-notifications.
// No remote imports, so this file can be unit-tested under Node.

/** Push-service answers that mean the subscription is gone for good and can be deleted. */
const GONE_STATUSES = new Set([404, 410]);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The HTTP status the push service answered with, or null when the send failed
 * before any answer (network error, bad keys). web-push puts it on `statusCode`;
 * the error message itself never contains the number.
 */
export function pushStatusCode(err: unknown): number | null {
  if (err && typeof err === "object" && "statusCode" in err) {
    const code = (err as { statusCode: unknown }).statusCode;
    if (typeof code === "number") return code;
  }
  return null;
}

export function isGoneSubscription(status: number | null): boolean {
  return status !== null && GONE_STATUSES.has(status);
}

/** A short, log-safe reason for a failed send: the push service's body or the error message. */
export function pushFailureReason(err: unknown): string {
  if (err && typeof err === "object") {
    const body = (err as { body?: unknown }).body;
    if (typeof body === "string" && body.trim().length > 0) return body.trim().slice(0, 200);
  }
  return (err instanceof Error ? err.message : String(err)).slice(0, 200);
}

/** The deadline dates (YYYY-MM-DD, UTC) that are `daysBefore` days after `today`. */
export function targetDates(today: Date, daysBefore: number[]): string[] {
  return daysBefore.map((days) => {
    const target = new Date(today);
    target.setUTCDate(target.getUTCDate() + days);
    return target.toISOString().split("T")[0];
  });
}

export function getDaysLabel(deadline: string, today: Date): string {
  const diffMs = new Date(deadline).getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return diffDays <= 1 ? "1 dag" : `${diffDays} dagen`;
}

export interface ScheduledTestOptions {
  /** Pretend today is this date, so past deadlines can be replayed. */
  asOf: Date | null;
  /** Send only to this user's devices and only for this user's selected races. */
  onlyUserId: string | null;
}

/**
 * Reads the test options of a scheduled call: `asOf` (YYYY-MM-DD) and `onlyUserId` (uuid).
 * Either may be absent. `asOf` without `onlyUserId` is refused, so a replayed date can
 * never reach every subscriber. Returns an error message for invalid input.
 */
export function parseScheduledTestOptions(
  body: Record<string, unknown>,
): ScheduledTestOptions | { error: string } {
  const { asOf, onlyUserId } = body;

  if (onlyUserId !== undefined && (typeof onlyUserId !== "string" || !UUID.test(onlyUserId))) {
    return { error: "onlyUserId must be a uuid" };
  }
  if (asOf !== undefined) {
    if (typeof asOf !== "string" || !ISO_DATE.test(asOf) || Number.isNaN(Date.parse(`${asOf}T00:00:00Z`))) {
      return { error: "asOf must be a YYYY-MM-DD date" };
    }
    if (onlyUserId === undefined) {
      return { error: "asOf needs onlyUserId" };
    }
  }

  return {
    asOf: typeof asOf === "string" ? new Date(`${asOf}T12:00:00Z`) : null,
    onlyUserId: typeof onlyUserId === "string" ? onlyUserId : null,
  };
}
