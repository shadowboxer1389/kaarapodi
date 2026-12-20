export interface Settings {
  operating_days: number[];
  open_time: string;   // "HH:MM:SS"
  close_time: string;
  timezone: string;
  ordering_enabled: boolean;
  [k: string]: unknown;
}

const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

function localParts(date: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(date);
  const get = (t: string) => f.find(p => p.type === t)!.value;
  const day = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(get("weekday"));
  const hh = get("hour") === "24" ? "00" : get("hour");
  return { day, minutes: Number(hh) * 60 + Number(get("minute")) };
}
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function orderingStatus(s: Settings, now = new Date()) {
  const days = s.operating_days.map(d => DAY_NAMES[d]);
  const base = { operatingDays: days, opensAt: s.open_time.slice(0,5), closesAt: s.close_time.slice(0,5) };
  if (!s.ordering_enabled) return { ...base, open: false, reason: "Ordering is paused by the business.", next: null };

  const { day, minutes } = localParts(now, s.timezone);
  const open = toMin(s.open_time), close = toMin(s.close_time);
  if (s.operating_days.includes(day) && minutes >= open && minutes < close)
    return { ...base, open: true, reason: null, next: null };

  // Find the next opening (today if still before opening, otherwise a later day)
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    if (!s.operating_days.includes(d)) continue;
    if (i === 0 && minutes >= open) continue;
    const label = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[d];
    return { ...base, open: false, reason: "Ordering is closed right now.",
      next: `${label} from ${base.opensAt}` };
  }
  return { ...base, open: false, reason: "No operating days are configured.", next: null };
}
