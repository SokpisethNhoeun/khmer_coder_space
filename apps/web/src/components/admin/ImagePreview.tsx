'use client';

import { useEffect, useState } from 'react';
import { initials } from '@/lib/client/format';
import { cn } from '@/lib/utils';

type Props = {
  src?: string | null;
  /** Used for the initials fallback tile and alt text. */
  name: string;
  className?: string;
  fit?: 'cover' | 'contain';
};

/** Plain <img> preview (no next/image remote config) with an initials-tile fallback on empty/broken URLs (§1.2). */
export function ImagePreview({ src, name, className, fit = 'cover' }: Props) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const url = src?.trim();
  const box = cn('bg-muted shrink-0 overflow-hidden rounded-lg border', className ?? 'size-10');

  if (!url || broken) {
    return (
      <div className={cn(box, 'text-muted-foreground flex items-center justify-center text-xs font-semibold')}>
        {initials(name || '?')}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      loading='lazy'
      decoding='async'
      className={cn(box, fit === 'cover' ? 'object-cover' : 'object-contain')}
      onError={() => setBroken(true)}
    />
  );
}

export default ImagePreview;
