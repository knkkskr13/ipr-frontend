export function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayIso(): string {
  // Use local date, not UTC — avoids the UTC-vs-IST offset causing
  // the filing-window check to fail between 00:00–05:30 IST.
  return new Date().toLocaleDateString('en-CA'); // 'en-CA' always gives YYYY-MM-DD
}

export function addDaysIso(days: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
}

export function currentReportingYear(): string {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-${String(year + 1).slice(-2)}`;
}

/**
 * Returns { value, label }[] for the Reporting Year dropdown.
 * Generates previous, current, and next Indian financial-year sessions.
 * If `extraValue` (e.g. a saved value from an existing return) is not in
 * the generated list it is prepended so the dropdown always shows it.
 */
export function getReportingYearOptions(extraValue?: string): { value: string; label: string }[] {
  const now = new Date();
  const currentStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const sessions: string[] = [];
  for (let offset = -1; offset <= 1; offset++) {
    const y = currentStart + offset;
    sessions.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  const options = sessions.map((s) => ({ value: s, label: s }));
  if (extraValue && !sessions.includes(extraValue)) {
    options.unshift({ value: extraValue, label: extraValue });
  }
  return options;
}
