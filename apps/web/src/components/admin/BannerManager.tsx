'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { sileo } from 'sileo';
import type { BannerInput, BannerView } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { BannerFormDialog } from '@/components/admin/BannerFormDialog';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { ImagePreview } from '@/components/admin/ImagePreview';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { apiGet, apiPost, fetcher } from '@/lib/client/fetcher';

const MAX_BANNERS = 10;

type ListResponse = BannerView[] | { banners: BannerView[] };

function sortBanners(list: BannerView[]): BannerView[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
}

export type BannerManagerProps = {
  /** Collection endpoint: "/api/admin/banners" or "/api/reseller/banners" (items at `${endpoint}/${id}`). */
  endpoint: string;
};

/** List / add / edit / delete / reorder / toggle a store's banners (§4.12). */
export function BannerManager({ endpoint }: BannerManagerProps) {
  const [banners, setBanners] = useState<BannerView[] | null>(null);
  const [editing, setEditing] = useState<BannerView | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiGet<ListResponse>(endpoint);
      setBanners(sortBanners(Array.isArray(data) ? data : data.banners));
    } catch {
      setBanners((prev) => prev ?? []);
    }
  }, [endpoint]);

  useEffect(() => {
    void load();
  }, [load]);

  const nextSortOrder = useMemo(
    () => (banners && banners.length ? Math.max(...banners.map((b) => b.sortOrder)) + 1 : 0),
    [banners]
  );

  const itemUrl = (id: string) => `${endpoint}/${encodeURIComponent(id)}`;

  async function save(values: BannerInput) {
    if (editing) {
      await fetcher<BannerView>(itemUrl(editing.id), { method: 'PATCH', body: values });
      sileo.success({ title: 'Banner saved' });
    } else {
      await apiPost<BannerView>(endpoint, values);
      sileo.success({ title: 'Banner added' });
    }
    await load();
  }

  async function toggleActive(b: BannerView, active: boolean) {
    setBusy(true);
    try {
      await fetcher<BannerView>(itemUrl(b.id), { method: 'PATCH', body: { active } });
      setBanners((prev) => (prev ? prev.map((x) => (x.id === b.id ? { ...x, active } : x)) : prev));
    } catch {
      // toast shown by fetcher
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    if (!banners) return;
    const target = index + dir;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    try {
      // Re-number positions 0..n-1 and patch only the rows that changed.
      const changes = next
        .map((b, i) => ({ b, i }))
        .filter(({ b, i }) => b.sortOrder !== i);
      for (const { b, i } of changes) {
        await fetcher<BannerView>(itemUrl(b.id), { method: 'PATCH', body: { sortOrder: i } });
      }
      setBanners(next.map((b, i) => ({ ...b, sortOrder: i })));
    } catch {
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: BannerView) {
    // Body {} so the request is JSON (handle() requires JSON on every unsafe method).
    await fetcher<unknown>(itemUrl(b.id), { method: 'DELETE', body: {} });
    sileo.success({ title: 'Banner deleted' });
    await load();
  }

  const full = (banners?.length ?? 0) >= MAX_BANNERS;

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-muted-foreground text-sm'>
          {banners ? `${banners.length} of ${MAX_BANNERS} banners` : 'Loading banners...'}
        </p>
        <Button
          size='sm'
          disabled={!banners || full}
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus />
          Add banner
        </Button>
      </div>

      {banners === null ? (
        <div className='flex flex-col gap-2'>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className='h-20 w-full rounded-lg' />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <Card className='shadow-none'>
          <CardContent className='flex flex-col items-center gap-3 py-8'>
            <p className='text-muted-foreground text-sm'>No banners yet.</p>
            <Button
              size='sm'
              variant='outline'
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus />
              Add banner
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className='flex flex-col gap-2'>
          {banners.map((b, i) => (
            <li key={b.id}>
              <Card className='py-3 shadow-none'>
                <CardContent className='flex flex-wrap items-center gap-3 px-3 sm:flex-nowrap'>
                  <ImagePreview src={b.imageUrl} name={b.title} className='h-14 w-24' />
                  <div className='min-w-0 flex-1 basis-40'>
                    <div className='flex items-center gap-2'>
                      <span className='truncate text-sm font-medium'>{b.title}</span>
                      <StatusBadge status={b.active ? 'ACTIVE' : 'HIDDEN'} />
                    </div>
                    {b.subtitle ? (
                      <p className='text-muted-foreground truncate text-sm'>{b.subtitle}</p>
                    ) : null}
                    {b.linkUrl ? (
                      <p className='text-muted-foreground truncate font-mono text-xs'>
                        {b.linkUrl}
                        {b.buttonText ? ` · ${b.buttonText}` : ''}
                      </p>
                    ) : null}
                  </div>
                  <div className='ml-auto flex items-center gap-1'>
                    <Switch
                      size='sm'
                      checked={b.active}
                      disabled={busy}
                      aria-label={b.active ? 'Hide banner' : 'Show banner'}
                      onCheckedChange={(v) => void toggleActive(b, v)}
                    />
                    <Button
                      variant='ghost'
                      size='icon'
                      aria-label='Move up'
                      disabled={busy || i === 0}
                      onClick={() => void move(i, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      aria-label='Move down'
                      disabled={busy || i === banners.length - 1}
                      onClick={() => void move(i, 1)}
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      aria-label='Edit banner'
                      onClick={() => {
                        setEditing(b);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button variant='ghost' size='icon' aria-label='Delete banner'>
                          <Trash2 />
                        </Button>
                      }
                      title='Delete banner?'
                      description={`"${b.title}" will be removed from the storefront.`}
                      confirmText='Delete'
                      destructive
                      onConfirm={() => remove(b)}
                    />
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <BannerFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        banner={editing}
        nextSortOrder={nextSortOrder}
        onSubmit={save}
      />
    </div>
  );
}

export default BannerManager;
