export function formatCurrency(amount: number, currency = 'PKR'): string {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Extract a human-readable error message from any error type.
 * Handles Supabase errors (PostgREST), network errors, and generic Error objects.
 * Never returns a generic "Operation Failed" — always surfaces the real cause.
 */
export function getErrorMessage(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (!err) return fallback;

  // Supabase/PostgREST error: { message, code, details, hint }
  if (typeof err === 'object' && 'message' in err) {
    const msg = (err as { message: string }).message;
    if (msg && msg.trim()) return msg;
  }

  // String error
  if (typeof err === 'string') return err;

  // Error with code property
  if (typeof err === 'object' && 'code' in err) {
    const code = (err as { code: string }).code;
    if (code) return `Database error: ${code}`;
  }

  return fallback;
}
