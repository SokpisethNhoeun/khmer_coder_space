import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Label + input (h-8) pair; `tall` renders a textarea. */
export function FieldSkeleton({ tall = false, withHint = false }: { tall?: boolean; withHint?: boolean }) {
  return (
    <div className='flex flex-col gap-2'>
      <Skeleton className='h-4 w-24' />
      <Skeleton className={cn('w-full rounded-lg', tall ? 'h-20' : 'h-8')} />
      {withHint ? <Skeleton className='h-3 w-48 max-w-full' /> : null}
    </div>
  );
}

type FieldsSkeletonProps = {
  fields?: number;
  /** 2 → `sm:grid-cols-2` like the settings / player-ID forms. */
  columns?: 1 | 2;
  /** Index of a field rendered as a textarea. */
  tallIndex?: number;
  withHints?: boolean;
  className?: string;
};

/** Grid of label + input pairs (no card). */
export function FieldsSkeleton({ fields = 3, columns = 1, tallIndex, withHints = false, className }: FieldsSkeletonProps) {
  return (
    <div className={cn('grid gap-4', columns === 2 && 'sm:grid-cols-2', className)}>
      {Array.from({ length: fields }, (_, i) => (
        <FieldSkeleton key={i} tall={i === tallIndex} withHint={withHints} />
      ))}
    </div>
  );
}

type FormSkeletonProps = FieldsSkeletonProps & {
  /** Card title + description above the fields. */
  withHeader?: boolean;
  withSubmit?: boolean;
};

/** Settings-style form card: header, fields, submit button in the footer. */
export function FormSkeleton({ withHeader = true, withSubmit = true, className, ...fields }: FormSkeletonProps) {
  return (
    <Card className={cn('shadow-none', className)}>
      {withHeader ? (
        <CardHeader className='gap-2'>
          <Skeleton className='h-5 w-40' />
          <Skeleton className='h-4 w-72 max-w-full' />
        </CardHeader>
      ) : null}
      <CardContent className={withHeader ? 'pt-4' : undefined}>
        <FieldsSkeleton {...fields} />
      </CardContent>
      {withSubmit ? (
        <CardFooter className='pt-4'>
          <Skeleton className='h-8 w-28 rounded-lg' />
        </CardFooter>
      ) : null}
    </Card>
  );
}
