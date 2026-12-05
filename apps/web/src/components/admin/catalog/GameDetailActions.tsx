'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import type { AdminGameRow } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import { GameFormDialog } from './GameFormDialog';

/** Header actions on /admin/catalog/[id]: back to the catalog + edit this game. */
export function GameDetailActions({ game }: { game: AdminGameRow }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant='outline' size='sm' nativeButton={false} render={<Link href='/admin/catalog' />}>
        <ArrowLeft />
        Catalog
      </Button>
      <Button size='sm' onClick={() => setOpen(true)}>
        <Pencil />
        Edit game
      </Button>
      <GameFormDialog open={open} onOpenChange={setOpen} game={game} nextSortOrder={game.sortOrder} />
    </>
  );
}

export default GameDetailActions;
