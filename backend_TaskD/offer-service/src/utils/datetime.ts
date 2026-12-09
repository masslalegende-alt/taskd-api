const DAYS_AHEAD = 1;

export function startOfNextUtcDay(now: Date = new Date()): Date {
  // Le calendrier UTC évite qu'une deadline dépende du fuseau de la machine.
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + DAYS_AHEAD,
    ),
  );
}

export function isDeadlineFarEnough(
  value: string | Date,
  now: Date = new Date(),
): boolean {
  const deadline = parseDeadline(value);
  return deadline !== null && deadline >= startOfNextUtcDay(now);
}

export function isDeadlineOpen(
  value: string | Date,
  now: Date = new Date(),
): boolean {
  const deadline = parseDeadline(value);
  return deadline !== null && deadline > now;
}

function parseDeadline(value: string | Date): Date | null {
  const deadline = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(deadline.getTime()) ? null : deadline;
}
