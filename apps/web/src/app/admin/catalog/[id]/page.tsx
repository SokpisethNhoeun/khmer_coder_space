import { notFound } from 'next/navigation';
import { adminGetGame, type AdminGameRow, Id, isAppError } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { GameDetailActions } from '@/components/admin/catalog/GameDetailActions';
import { GameSummary } from '@/components/admin/catalog/GameSummary';
import { ProductsTable } from '@/components/admin/catalog/ProductsTable';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';

async function loadGame(rawId: string): Promise<AdminGameRow> {
  const id = Id.safeParse(rawId);
  if (!id.success) notFound();
  try {
    return await adminGetGame(id.data);
  } catch (e) {
    if (isAppError(e) && e.code === 'NOT_FOUND') notFound();
    throw e;
  }
}

export default async function AdminGamePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const game = await loadGame((await params).id);
  return (
    <PageContainer
      pageTitle={game.name}
      pageDescription='Packages and base prices'
      pageHeaderAction={<GameDetailActions game={game} />}
    >
      <GameSummary game={game} />
      <ProductsTable gameId={game.id} products={game.products} />
    </PageContainer>
  );
}
