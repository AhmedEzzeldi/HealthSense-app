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

const DAY_KEY_TO_I18N: Record<keyof WeeklySchedule, string> = {
  mon: "schedule.dayMonLong",
  tue: "schedule.dayTueLong",
  wed: "schedule.dayWedLong",
  thu: "schedule.dayThuLong",
  fri: "schedule.dayFriLong",
  sat: "schedule.daySatLong",
  sun: "schedule.daySunLong",
};

export type Translator = (key: string, opts?: Record<string, unknown>) => string;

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
  t?: Translator,
): OpenStatus {
  const todayKey = DAY_KEYS[now.getDay()];
  const today = schedule[todayKey];
  const todayLabel = t ? t(DAY_KEY_TO_I18N[todayKey]) : DAY_LABELS[todayKey];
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

export function statusBadge(status: OpenStatus, t?: Translator): string {
  if (status.isOpen) {
    if (status.closesAt && status.closesAt !== "23:59") {
      return t ? t("schedule.openUntil", { time: status.closesAt }) : `Open · until ${status.closesAt}`;
    }
    return t ? t("schedule.open247") : "Open 24/7";
  }
  if (status.reason === "before_open") {
    return t ? t("schedule.closedOpensAt", { time: status.opensAt ?? "" }) : `Closed · opens at ${status.opensAt}`;
  }
  if (status.reason === "after_close") return t ? t("schedule.closed") : "Closed";
  return t ? t("schedule.closedToday") : "Closed today";
}

export function formatScheduleList(
  schedule: WeeklySchedule,
  t?: Translator,
): Array<{
  day: string;
  hours: string;
}> {
  return DAY_KEYS.map((key) => {
    const day = t ? t(DAY_KEY_TO_I18N[key]) : DAY_LABELS[key];
    const slot = schedule[key];
    if (!slot || slot.closed) return { day, hours: t ? t("schedule.closed") : "Closed" };
    if (slot.open === "00:00" && slot.close === "23:59") {
      return { day, hours: t ? t("schedule.open24h") : "Open 24 hours" };
    }
    return { day, hours: `${slot.open} – ${slot.close}` };
  });
}
