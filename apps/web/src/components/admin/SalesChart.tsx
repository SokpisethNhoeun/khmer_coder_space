'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { SalesDayRow } from '@shop/core/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { chartValue } from '@/lib/client/format';

const chartConfig = {
  revenue: { label: 'Revenue', color: 'var(--chart-1)' },
  profit: { label: 'Profit', color: 'var(--chart-2)' }
} satisfies ChartConfig;

function shortDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export type SalesChartProps = {
  data: SalesDayRow[];
  title?: string;
  description?: string;
};

/** Daily delivered revenue + profit (USD). Money strings → numbers via chartValue() for the axes only. */
export function SalesChart({ data, title = 'Sales', description }: SalesChartProps) {
  const rows = useMemo(
    () =>
      data.map((row) => ({
        date: row.date,
        label: shortDate(row.date),
        orders: row.orders,
        revenue: chartValue(row.revenue),
        profit: chartValue(row.profit)
      })),
    [data]
  );

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='text-base font-semibold'>{title}</CardTitle>
        <CardDescription>{description ?? `Last ${data.length} days, delivered orders (USD)`}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className='text-muted-foreground py-10 text-center text-sm'>No sales yet.</p>
        ) : (
          <ChartContainer config={chartConfig} className='aspect-auto h-64 w-full'>
            <BarChart data={rows} margin={{ left: 4, right: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
              <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `$${v}`} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='dot' />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey='revenue' fill='var(--color-revenue)' radius={4} />
              <Bar dataKey='profit' fill='var(--color-profit)' radius={4} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default SalesChart;
