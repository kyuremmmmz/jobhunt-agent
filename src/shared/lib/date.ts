// Every formatter takes an explicit time zone so server and client render the same text.

export function formatMonthDay(iso: string, timeZone: string) {
  const date = new Date(iso);
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone }).format(date),
    day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone }).format(date),
  };
}

export function formatTimeRange(startIso: string, endIso: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone })
    .formatRange(new Date(startIso), new Date(endIso));
}
