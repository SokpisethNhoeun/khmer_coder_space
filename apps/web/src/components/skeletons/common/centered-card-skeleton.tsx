import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FieldsSkeleton } from './form-skeleton';

type CenteredCardSkeletonProps = {
  /** Body; defaults to `fields` label + input pairs and a full-width submit button. */
  children?: ReactNode;
  fields?: number;
};

/** Auth-style card (AuthCard / ResellerCard): centered title + description, then a form or custom body. */
export function CenteredCardSkeleton({ children, fields = 2 }: CenteredCardSkeletonProps) {
  return (
    <Card>
      <CardHeader className='flex flex-col items-center gap-2'>
        <Skeleton className='h-6 w-40' />
        <Skeleton className='h-4 w-56 max-w-full' />
      </CardHeader>
      <CardContent>
        {children ?? (
          <div className='flex flex-col gap-4'>
            <FieldsSkeleton fields={fields} />
            <Skeleton className='h-8 w-full rounded-lg' />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
