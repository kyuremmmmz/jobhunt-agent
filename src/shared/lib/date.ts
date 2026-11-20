// Every formatter takes an explicit time zone so server and client render the same text.

// Node and browser ICU builds differ on narrow/thin no-break spaces ("10:30 – 11:30 AM"),
// which breaks hydration; collapse them to a plain space.
function normalizeSpaces(text: string) {
  return text.replace(/[   ]/g, ' ');
}

export function formatMonthDay(iso: string, timeZone: string) {
  const date = new Date(iso);
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone }).format(date),
    day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone }).format(date),
  };
}

export function formatTimeRange(startIso: string, endIso: string, timeZone: string) {
  return normalizeSpaces(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone })
      .formatRange(new Date(startIso), new Date(endIso)),
  );
}

/** "Nov 2, 2026" */
export function formatDate(iso: string, timeZone: string) {
  return normalizeSpaces(
    new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone })
      .format(new Date(iso)),
  );
}
