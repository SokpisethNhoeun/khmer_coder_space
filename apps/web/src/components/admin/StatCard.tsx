import { isValidElement, type ReactElement, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type StatCardProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** A lucide icon component (`icon={Wallet}`) or an element (`icon={<Wallet />}`). */
  icon?: LucideIcon | ReactElement;
};

/** One KPI tile: label, big value, optional muted hint. Works in server and client components. */
export function StatCard({ label, value, hint, icon }: StatCardProps) {
  let iconNode: ReactNode = null;
  if (isValidElement(icon)) {
    iconNode = icon;
  } else if (icon) {
    const Icon = icon as LucideIcon;
    iconNode = <Icon className='size-4' />;
  }
  return (
    <Card className='gap-2 py-4 shadow-none'>
      <CardHeader className='flex flex-row items-center justify-between gap-2 px-4'>
        <CardTitle className='text-muted-foreground text-sm font-normal'>{label}</CardTitle>
        {iconNode ? <span className='text-muted-foreground [&_svg]:size-4'>{iconNode}</span> : null}
      </CardHeader>
      <CardContent className='px-4'>
        <div className='text-2xl font-semibold tabular-nums'>{value}</div>
        {hint ? <p className='text-muted-foreground mt-1 text-xs'>{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export default StatCard;
