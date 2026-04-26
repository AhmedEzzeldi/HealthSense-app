export interface DaySchedule {
  open: string;
  close: string;
  closed?: boolean;
}

export type WeeklySchedule = {
  mon: DaySchedule;
  tue: DaySchedule;
  wed: DaySchedule;
  thu: DaySchedule;
  fri: DaySchedule;
  sat: DaySchedule;
  sun: DaySchedule;
};

const DAY_KEYS: Array<keyof WeeklySchedule> = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

const DAY_LABELS: Record<keyof WeeklySchedule, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function parseHHMM(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (Number.isNaN(h) || Number.isNaN(min)) return null;
  return h * 60 + min;
}

export interface OpenStatus {
  isOpen: boolean;
  closesAt?: string;
  opensAt?: string;
  reason: "open" | "closed_today" | "before_open" | "after_close";
  todayLabel: string;
}

export function getOpenStatus(
  schedule: WeeklySchedule,
  now: Date = new Date(),
): OpenStatus {
  const todayKey = DAY_KEYS[now.getDay()];
  const today = schedule[todayKey];
  const todayLabel = DAY_LABELS[todayKey];
  if (!today || today.closed) {
    return { isOpen: false, reason: "closed_today", todayLabel };
  }
  const open = parseHHMM(today.open);
  const close = parseHHMM(today.close);
  if (open == null || close == null) {
    return { isOpen: false, reason: "closed_today", todayLabel };
  }
  const cur = now.getHours() * 60 + now.getMinutes();
  // Handle wrap-around (e.g., 22:00 → 06:00) and full-day (00:00→23:59)
  const isFullDay = open === 0 && close >= 23 * 60 + 59;
  const isOpen =
    isFullDay ||
    (close > open ? cur >= open && cur < close : cur >= open || cur < close);
  if (isOpen) {
    return {
      isOpen: true,
      closesAt: today.close,
      reason: "open",
      todayLabel,
    };
  }
  if (cur < open) {
    return {
      isOpen: false,
      opensAt: today.open,
      reason: "before_open",
      todayLabel,
    };
  }
  return {
    isOpen: false,
    opensAt: today.open,
    reason: "after_close",
    todayLabel,
  };
}

export function statusBadge(status: OpenStatus): string {
  if (status.isOpen) {
    return status.closesAt && status.closesAt !== "23:59"
      ? `Open · until ${status.closesAt}`
      : "Open 24/7";
  }
  if (status.reason === "before_open") return `Closed · opens at ${status.opensAt}`;
  if (status.reason === "after_close") return "Closed";
  return "Closed today";
}

export function formatScheduleList(schedule: WeeklySchedule): Array<{
  day: string;
  hours: string;
}> {
  return DAY_KEYS.map((key) => {
    const day = DAY_LABELS[key];
    const slot = schedule[key];
    if (!slot || slot.closed) return { day, hours: "Closed" };
    if (slot.open === "00:00" && slot.close === "23:59") {
      return { day, hours: "Open 24 hours" };
    }
    return { day, hours: `${slot.open} – ${slot.close}` };
  });
}
