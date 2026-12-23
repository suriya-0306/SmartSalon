export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatTime12Hour(timeValue: string): string {
  if (!timeValue) return '—';
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(timeValue.trim());
  if (!match) return timeValue;

  const hours24 = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hours24)) return timeValue;

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${String(hours12).padStart(2, '0')}:${minutes} ${period}`;
}

export function formatDisplayDate(dateValue: string): string {
  if (!dateValue) return '—';
  const parsed = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateValue;

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeStatus(status: string): 'upcoming' | 'completed' | 'cancelled' | 'other' {
  const s = status.trim().toLowerCase();
  if (s === 'upcoming') return 'upcoming';
  if (s === 'completed') return 'completed';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  return 'other';
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
