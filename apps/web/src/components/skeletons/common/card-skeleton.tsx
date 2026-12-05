import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TextLinesSkeleton } from './text-lines-skeleton';

type CardSkeletonProps = {
  /** Muted text lines in the body; 0 renders a big value line instead (wallet-style card). */
  lines?: number;
  withDescription?: boolean;
  withFooter?: boolean;
  className?: string;
};

/** Generic card: title + description, body lines (or one big value), optional footer button. */
export function CardSkeleton({ lines = 3, withDescription = true, withFooter = false, className }: CardSkeletonProps) {
  return (
    <Card className={cn('shadow-none', className)}>
      <CardHeader className='gap-2'>
        <Skeleton className='h-5 w-36' />
        {withDescription ? <Skeleton className='h-4 w-64 max-w-full' /> : null}
      </CardHeader>
      <CardContent>
        {lines > 0 ? <TextLinesSkeleton lines={lines} /> : <Skeleton className='h-8 w-28' />}
      </CardContent>
      {withFooter ? (
        <CardFooter>
          <Skeleton className='h-8 w-32 rounded-lg' />
        </CardFooter>
      ) : null}
    </Card>
  );
}
