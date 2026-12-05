import type { AdminGameRow } from '@shop/core/client';
import { ImagePreview } from '@/components/admin/ImagePreview';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { CATEGORY_LABELS, PRESET_LABELS } from './labels';

/** Compact game card above the packages table. */
export function GameSummary({ game }: { game: AdminGameRow }) {
  return (
    <div className='mb-6 flex flex-wrap items-center gap-4 rounded-lg border p-4'>
      <ImagePreview src={game.imageUrl} name={game.name} className='size-16' />
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='font-semibold'>{game.name}</span>
          <StatusBadge status={game.active ? 'ACTIVE' : 'INACTIVE'} />
          {game.popular && <Badge variant='outline'>Popular</Badge>}
        </div>
        <span className='text-muted-foreground text-sm'>{game.tagline || 'No tagline'}</span>
        <span className='text-muted-foreground text-xs'>
          /{game.slug} · {CATEGORY_LABELS[game.category]} · {PRESET_LABELS[game.inputPreset]}
          {game.currencyName ? ` · ${game.currencyName}` : ''}
          {game.aliases.length ? ` · aliases: ${game.aliases.join(', ')}` : ''}
        </span>
      </div>
    </div>
  );
}

export default GameSummary;
