export const HOUR = 3600000;
const stationClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Berlin", weekday: "long", hour: "2-digit", hourCycle: "h23"
});

export function stationTime(time = Date.now()) {
  const parts = stationClock.formatToParts(time);
  return {
    day: parts.find(part => part.type === "weekday").value.toLowerCase(),
    hour: Number(parts.find(part => part.type === "hour").value)
  };
}

// Walk real hours, so a missing or repeated 02:00 in Berlin is handled
// exactly as it is by the live player. A skipped weekly slot can recur next week.
export function airtimes(config, now = Date.now()) {
  const days = new Map();
  const scheduled = new Set();
  for (const day of config.weekdays) {
    const slots = day.slots === "default" ? config.defaultSlots : day.slots;
    days.set(day.id, new Map(slots.map(slot => [slot.hour, slot.show])));
    for (const slot of slots) scheduled.add(slot.show);
  }
  function showAt(timestamp) {
    const {day, hour} = stationTime(timestamp);
    return days.get(day)?.get(hour);
  }
  const start = Math.floor(now / HOUR) * HOUR;
  const next = new Map();
  for (let i = 1; i <= 14 * 24 + 1 && next.size < scheduled.size; i++) {
    const timestamp = start + i * HOUR;
    const id = showAt(timestamp);
    if (id && !next.has(id)) next.set(id, timestamp);
  }
  return { live: showAt(start), next };
}

// The UI language is independent of the listener's device time zone.
export function localTimes(locale, timeZone) {
  const date = new Intl.DateTimeFormat(locale, {timeZone, weekday: "short", day: "2-digit", month: "2-digit"});
  const clock = new Intl.DateTimeFormat(locale, {timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
  return {
    appointment: timestamp => `${date.format(timestamp)} · ${clock.format(timestamp)}`,
    range: timestamp => `${clock.format(timestamp)}–${clock.format(timestamp + HOUR)}`
  };
}
