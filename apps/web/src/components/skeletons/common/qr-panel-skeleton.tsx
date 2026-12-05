import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Payment QR block: heading, square QR, amount, countdown, action button, fine print. */
export function QrPanelSkeleton({ qrSize = 'size-56', className }: { qrSize?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-4 py-2', className)}>
      <Skeleton className='h-5 w-28' />
      <Skeleton className={cn('rounded-lg', qrSize)} />
      <Skeleton className='h-8 w-24' />
      <Skeleton className='h-4 w-36' />
      <Skeleton className='h-8 w-44 rounded-lg' />
      <Skeleton className='h-3 w-64 max-w-full' />
    </div>
  );
}
