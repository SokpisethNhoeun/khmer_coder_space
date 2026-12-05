'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { DataTable } from '@/components/admin/DataTable';
import { Button } from '@/components/ui/button';
import { aiLogColumns } from './columns';
import type { AiLogItem } from './types';

export type AiLogsViewProps = {
  logs: AiLogItem[];
  flaggedOnly: boolean;
  /** storeId -> slug ('main' for the main store). */
  storeLabels: Record<string, string>;
};

/** Last 100 AI turns with a "Flagged only" toggle (?flagged=1). All text is rendered as plain text. */
export function AiLogsView({ logs, flaggedOnly, storeLabels }: AiLogsViewProps) {
  const columns = useMemo(() => aiLogColumns(storeLabels), [storeLabels]);
  const toggle = (
    <Button
      variant={flaggedOnly ? 'default' : 'outline'}
      size='sm'
      nativeButton={false}
      aria-pressed={flaggedOnly}
      render={<Link href={flaggedOnly ? '/admin/ai-logs' : '/admin/ai-logs?flagged=1'} />}
    >
      <ShieldAlert />
      Flagged only
    </Button>
  );

  if (logs.length === 0) {
    return (
      <div className='flex flex-col items-start gap-3 rounded-lg border p-6'>
        <p className='text-muted-foreground text-sm'>
          {flaggedOnly ? 'No flagged AI messages.' : 'No AI messages yet.'}
        </p>
        {flaggedOnly ? (
          <Button variant='outline' size='sm' nativeButton={false} render={<Link href='/admin/ai-logs' />}>
            Show all logs
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <DataTable
      columns={columns}
      data={logs}
      searchKey='input'
      searchPlaceholder='Search input text...'
      toolbar={toggle}
    />
  );
}

export default AiLogsView;
