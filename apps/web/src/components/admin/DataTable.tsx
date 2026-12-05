'use client';

import * as React from 'react';
import { type ColumnDef as TanstackColumnDef, type RowData, useTable } from '@tanstack/react-table';
import { Search } from 'lucide-react';
import { DataTable as TemplateDataTable } from '@/components/data-table/data-table';
import { Input } from '@/components/ui/input';
import { type DataTableFeatures, dataTableFeatures } from '@/lib/data-table-features';

/**
 * Column definition for the admin/dashboard DataTable (TanStack Table v9 with the template's feature set).
 * Example: `const columns: ColumnDef<OrderView>[] = [{ accessorKey: "code", header: "Code" },
 *   { id: "actions", header: "", cell: ({ row }) => <Actions order={row.original} /> }]`
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ColumnDef<T extends RowData> = TanstackColumnDef<DataTableFeatures, T, any>;

export type DataTableProps<T extends RowData> = {
  columns: ColumnDef<T>[];
  data: T[];
  /** Row field searched by the box above the table (case-insensitive "contains"). */
  searchKey?: string;
  searchPlaceholder?: string;
  /** Extra controls rendered next to the search box (e.g. a status filter). */
  toolbar?: React.ReactNode;
};

function fieldText(row: unknown, key: string): string {
  if (!row || typeof row !== 'object') return '';
  const value = (row as Record<string, unknown>)[key];
  if (value === null || value === undefined) return '';
  return String(value).toLowerCase();
}

/** Client-side table: sorting + pagination (template DataTable UI) + optional single-field search. */
export function DataTable<T extends RowData>({
  columns,
  data,
  searchKey,
  searchPlaceholder,
  toolbar
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState('');

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchKey || !q) return data;
    return data.filter((row) => fieldText(row, searchKey).includes(q));
  }, [data, query, searchKey]);

  const table = useTable(
    {
      features: dataTableFeatures,
      columns,
      data: rows,
      // Compact default width hint: columns still grow to fit their content, but the table's
      // min-width (sum of sizes) no longer forces a horizontal scroll on a normal desktop.
      defaultColumn: { size: 100 },
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
      autoResetPageIndex: true
    },
    (state) => ({ pagination: state.pagination, sorting: state.sorting })
  );

  const showToolbar = Boolean(searchKey) || Boolean(toolbar);

  return (
    <div className='flex min-h-[420px] flex-1 flex-col'>
      <TemplateDataTable table={table}>
        {showToolbar && (
          <div className='flex flex-wrap items-center gap-2'>
            {searchKey && (
              <div className='relative w-full max-w-xs'>
                <Search className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder ?? 'Search...'}
                  className='h-8 pl-8'
                  aria-label='Search table'
                />
              </div>
            )}
            {toolbar}
          </div>
        )}
      </TemplateDataTable>
    </div>
  );
}

export default DataTable;
