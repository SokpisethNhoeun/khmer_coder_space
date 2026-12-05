import { z } from 'zod';
import { ORDER_STATUSES, getStoreBySlug, listOrders, listResellers, type OrderView } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { OrdersTable } from '@/components/admin/orders/OrdersTable';
import { requireAdminPage } from '@/lib/session';

const StatusParam = z.enum(ORDER_STATUSES).optional().catch(undefined);
const StoreParam = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,20}$/).optional().catch(undefined);

type Props = { searchParams: Promise<{ status?: string; store?: string }> };

export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireAdminPage();
  const sp = await searchParams;
  const status = StatusParam.parse(sp.status);
  const storeSlug = StoreParam.parse(sp.store);

  const [store, resellers] = await Promise.all([
    storeSlug ? getStoreBySlug(storeSlug) : Promise.resolve(null),
    listResellers()
  ]);

  let orders: OrderView[] = [];
  if (!storeSlug || store) {
    orders = await listOrders({ storeId: store?.id, status, limit: 100 });
  }

  const stores = [
    { value: 'main', label: 'Main store' },
    ...resellers.map((r) => ({ value: r.slug, label: `${r.storeName} (${r.slug})` }))
  ];

  return (
    <PageContainer pageTitle='Orders' pageDescription='Latest 100 orders across all stores. Deliver, fail or refund.'>
      <OrdersTable orders={orders} status={status ?? null} store={storeSlug ?? null} stores={stores} />
    </PageContainer>
  );
}
