import type { ReactNode } from 'react';

type LoadingRegionProps = {
  /** Screen-reader text announced while the placeholder is shown. */
  label?: string;
  className?: string;
  children: ReactNode;
};

/** Accessible wrapper for every route skeleton: role=status + sr-only label; the placeholder shapes are aria-hidden. */
export function LoadingRegion({ label = 'Loading', className, children }: LoadingRegionProps) {
  return (
    <div role='status' aria-busy='true' className={className}>
      <span className='sr-only'>{label}</span>
      <div aria-hidden='true' className='contents'>
        {children}
      </div>
    </div>
  );
}
