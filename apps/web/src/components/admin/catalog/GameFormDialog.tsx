'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { sileo } from 'sileo';
import type { z } from 'zod';
import { type AdminGameRow, GAME_CATEGORIES, GameInput, INPUT_PRESETS } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/admin/FormField';
import { ImagePreview } from '@/components/admin/ImagePreview';
import { fetcher } from '@/lib/client/fetcher';
import { AliasesInput } from './AliasesInput';
import { CATEGORY_LABELS, PRESET_LABELS } from './labels';

type GameValues = z.input<typeof GameInput>;

function toValues(g: AdminGameRow | null, nextSortOrder: number): GameValues {
  return {
    slug: g?.slug ?? '',
    name: g?.name ?? '',
    imageUrl: g?.imageUrl ?? '',
    category: g?.category ?? 'MOBILE',
    inputPreset: g?.inputPreset ?? 'PLAYER_ID',
    popular: g?.popular ?? false,
    aliases: g?.aliases ?? [],
    currencyName: g?.currencyName ?? '',
    tagline: g?.tagline ?? '',
    active: g?.active ?? true,
    sortOrder: g?.sortOrder ?? nextSortOrder
  };
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create. */
  game: AdminGameRow | null;
  nextSortOrder: number;
};

/** Create / edit a game. Edit sends the full form as a PATCH (the server validates it with GameUpdateInput). */
export function GameFormDialog({ open, onOpenChange, game, nextSortOrder }: Props) {
  const router = useRouter();
  const form = useForm<GameValues, unknown, GameInput>({
    resolver: zodResolver(GameInput),
    defaultValues: toValues(game, nextSortOrder)
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (open) form.reset(toValues(game, nextSortOrder));
  }, [open, game, nextSortOrder, form]);

  const imageUrl = form.watch('imageUrl');
  const name = form.watch('name');
  const tagline = form.watch('tagline') ?? '';

  async function submit(values: GameInput) {
    try {
      if (game) {
        await fetcher<AdminGameRow>(`/api/admin/games/${game.id}`, { method: 'PATCH', body: values });
        sileo.success({ title: 'Game saved' });
      } else {
        await fetcher<AdminGameRow>('/api/admin/games', { method: 'POST', body: values });
        sileo.success({ title: 'Game added' });
      }
      onOpenChange(false);
      router.refresh();
    } catch {
      // fetcher already showed the error toast (e.g. SLUG_TAKEN)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <form onSubmit={form.handleSubmit(submit)} noValidate className='flex flex-col gap-4'>
          <DialogHeader>
            <DialogTitle>{game ? 'Edit game' : 'Add game'}</DialogTitle>
            <DialogDescription>Games are never deleted. Turn off Active to hide one.</DialogDescription>
          </DialogHeader>

          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label='Name' htmlFor='game-name' error={errors.name?.message}>
              <Input id='game-name' placeholder='Mobile Legends' {...form.register('name')} />
            </FormField>
            <FormField
              label='Slug'
              htmlFor='game-slug'
              error={errors.slug?.message}
              description='Lowercase letters, numbers and dashes. Used in /game/<slug>.'
            >
              <Input id='game-slug' placeholder='mlbb' {...form.register('slug')} />
            </FormField>
          </div>

          <FormField
            label='Tagline'
            htmlFor='game-tagline'
            error={errors.tagline?.message}
            description={`${tagline.length}/60 · shown under the game tile`}
          >
            <Input id='game-tagline' maxLength={60} placeholder='Diamonds, instant' {...form.register('tagline')} />
          </FormField>

          <FormField
            label='Image URL'
            htmlFor='game-image'
            error={errors.imageUrl?.message}
            description='http(s) URL of a square image. Leave empty for an initials tile.'
          >
            <div className='flex items-center gap-3'>
              <Input id='game-image' placeholder='https://...' {...form.register('imageUrl')} />
              <ImagePreview src={imageUrl} name={name || 'Game'} className='size-14' />
            </div>
          </FormField>

          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label='Category' htmlFor='game-category' error={errors.category?.message}>
              <NativeSelect id='game-category' className='w-full' {...form.register('category')}>
                {GAME_CATEGORIES.map((c) => (
                  <NativeSelectOption key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField
              label='Input preset'
              htmlFor='game-preset'
              error={errors.inputPreset?.message}
              description='Fields the customer fills at checkout.'
            >
              <NativeSelect id='game-preset' className='w-full' {...form.register('inputPreset')}>
                {INPUT_PRESETS.map((p) => (
                  <NativeSelectOption key={p} value={p}>
                    {PRESET_LABELS[p]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <FormField
            label='Aliases'
            htmlFor='game-aliases'
            error={errors.aliases?.message ?? errors.aliases?.find?.((a) => a?.message)?.message}
            description='Comma-separated. Used by search and the AI assistant.'
          >
            <Controller
              control={form.control}
              name='aliases'
              render={({ field }) => (
                <AliasesInput id='game-aliases' value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
              )}
            />
          </FormField>

          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField
              label='Currency name'
              htmlFor='game-currency'
              error={errors.currencyName?.message}
              description='e.g. Diamonds, UC, VP'
            >
              <Input id='game-currency' {...form.register('currencyName')} />
            </FormField>
            <FormField label='Sort order' htmlFor='game-sort' error={errors.sortOrder?.message}>
              <Input
                id='game-sort'
                type='number'
                min={0}
                max={10000}
                {...form.register('sortOrder', { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <div className='flex flex-wrap gap-6'>
            <Controller
              control={form.control}
              name='popular'
              render={({ field }) => (
                <div className='flex items-center gap-2'>
                  <Switch id='game-popular' checked={field.value ?? false} onCheckedChange={field.onChange} />
                  <Label htmlFor='game-popular'>Popular</Label>
                </div>
              )}
            />
            <Controller
              control={form.control}
              name='active'
              render={({ field }) => (
                <div className='flex items-center gap-2'>
                  <Switch id='game-active' checked={field.value ?? true} onCheckedChange={field.onChange} />
                  <Label htmlFor='game-active'>Active</Label>
                </div>
              )}
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' disabled={isSubmitting} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting && <Loader2 className='animate-spin' />}
              {game ? 'Save game' : 'Add game'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default GameFormDialog;
