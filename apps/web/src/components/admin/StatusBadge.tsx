import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const GOOD = new Set(['ACTIVE', 'PAID', 'DELIVERED', 'EXECUTED', 'APPROVED']);
const BAD = new Set(['FAILED', 'REJECTED', 'SUSPENDED', 'EXPIRED', 'CLOSED', 'CANCELLED']);
const WAIT = new Set(['PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'CLOSING']);

/** "PENDING_PAYMENT" → "Pending payment". */
export function statusLabel(status: string): string {
  const words = status.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Neutral pill for any order / payment / store / withdrawal / wallet status. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toUpperCase();
  const tone = GOOD.has(s)
    ? 'border-emerald-600/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
    : BAD.has(s)
      ? 'border-red-600/20 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
      : WAIT.has(s)
        ? 'border-amber-600/20 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
        : 'border-border bg-muted text-muted-foreground';
  return (
    <Badge variant='outline' className={cn('rounded-md font-medium', tone, className)}>
      {statusLabel(s)}
    </Badge>
  );
}

export default StatusBadge;
