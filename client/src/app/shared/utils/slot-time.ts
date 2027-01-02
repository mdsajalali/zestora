export const BOOKING_CUTOFF_MINUTES = 30;

/**
 * Parses a slot string like "19:30" or "7:30 PM" into { hours, minutes } (24h).
 */
export function parseSlotTime(slotTime: string): { hours: number; minutes: number } | null {
  const cleaned = String(slotTime ?? '').trim().toUpperCase();
  const match = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3];

  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return { hours, minutes };
}

/**
 * Returns true when today's booking window for the given slot has closed
 * (mirrors the backend's 30-minute cutoff rule).
 */
export function isTodaySlotExpired(
  slotTime: string,
  now = new Date(),
  cutoffMinutes = BOOKING_CUTOFF_MINUTES,
): boolean {
  const parsed = parseSlotTime(slotTime);
  if (!parsed) return false;

  const slotDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    parsed.hours,
    parsed.minutes,
    0,
    0,
  );
  return now.getTime() > slotDate.getTime() - cutoffMinutes * 60_000;
}

/**
 * Returns tomorrow's local date formatted as YYYY-MM-DD.
 */
export function getTomorrowIsoDate(now = new Date()): string {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const y = tomorrow.getFullYear();
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const d = String(tomorrow.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface TodaySlotSummary {
  total: number;
  activeSlots: string[];
  expiredSlots: string[];
  allExpired: boolean;
}

export function getTodaySlotSummary(slots: string[] | undefined, now = new Date()): TodaySlotSummary {
  const list = Array.isArray(slots) ? slots : [];
  const activeSlots: string[] = [];
  const expiredSlots: string[] = [];

  for (const slot of list) {
    if (isTodaySlotExpired(slot, now)) {
      expiredSlots.push(slot);
    } else {
      activeSlots.push(slot);
    }
  }

  return {
    total: list.length,
    activeSlots,
    expiredSlots,
    allExpired: list.length > 0 && activeSlots.length === 0,
  };
}
