import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** AI assistant page body: message bubbles + composer, inside the same min-h-[520px] frame as AssistantChat. */
export function ChatSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex min-h-[520px] flex-1 flex-col rounded-lg border', className)}>
      <div className='flex flex-1 flex-col gap-4 p-4'>
        <Skeleton className='h-16 w-3/4 max-w-md rounded-lg' />
        <div className='flex flex-wrap gap-2'>
          <Skeleton className='h-7 w-40 rounded-lg' />
          <Skeleton className='h-7 w-36 rounded-lg' />
          <Skeleton className='h-7 w-44 rounded-lg' />
        </div>
      </div>
      <div className='border-t p-3'>
        <Skeleton className='h-10 w-full rounded-lg' />
      </div>
    </div>
  );
}
