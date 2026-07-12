// Indian financial year convention: April–March.
// For a date in Jan–March, the session started the previous calendar year.
export function getCurrentSession(date: Date = new Date()): string {
  const month = date.getMonth(); // 0-indexed, so April = 3
  const year = date.getFullYear();
  const startYear = month >= 3 ? year : year - 1;
  const endYearShort = (startYear + 1) % 100;
  return `${startYear}-${String(endYearShort).padStart(2, '0')}`;
}

// Returns the current session plus the next `count` sessions, in order.
export function getSessionOptions(count: number = 3, date: Date = new Date()): string[] {
  const [startYearStr] = getCurrentSession(date).split('-');
  const startYear = Number(startYearStr);
  const options: string[] = [];
  for (let i = 0; i <= count; i++) {
    const y = startYear + i;
    options.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return options;
}

export function buildFilingWindowMessage(session: string): string {
  return `Annual IPR Return for Session ${session} is now open. Please complete and submit your return within the filing window.`;
}