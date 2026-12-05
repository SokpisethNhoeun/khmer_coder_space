'use client';

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import type { z } from 'zod';
import { BannerInput, type BannerView } from '@shop/core/client';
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
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/admin/FormField';
import { ImagePreview } from '@/components/admin/ImagePreview';

type BannerValues = z.input<typeof BannerInput>;

function toValues(b: BannerView | null, nextSortOrder: number): BannerValues {
  return {
    title: b?.title ?? '',
    subtitle: b?.subtitle ?? '',
    imageUrl: b?.imageUrl ?? '',
    linkUrl: b?.linkUrl ?? '',
    buttonText: b?.buttonText ?? '',
    sortOrder: b?.sortOrder ?? nextSortOrder,
    active: b?.active ?? true
  };
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create. */
  banner: BannerView | null;
  nextSortOrder: number;
  onSubmit: (values: BannerInput) => Promise<void>;
};

export function BannerFormDialog({ open, onOpenChange, banner, nextSortOrder, onSubmit }: Props) {
  const form = useForm<BannerValues, unknown, BannerInput>({
    resolver: zodResolver(BannerInput),
    defaultValues: toValues(banner, nextSortOrder)
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (open) form.reset(toValues(banner, nextSortOrder));
  }, [open, banner, nextSortOrder, form]);

  const imageUrl = form.watch('imageUrl');
  const title = form.watch('title');

  async function submit(values: BannerInput) {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className='sm:max-w-lg'>
        <form onSubmit={form.handleSubmit(submit)} noValidate className='flex flex-col gap-4'>
          <DialogHeader>
            <DialogTitle>{banner ? 'Edit banner' : 'Add banner'}</DialogTitle>
            <DialogDescription>Shown in the storefront slider, ordered by position.</DialogDescription>
          </DialogHeader>

          <FormField label='Title' htmlFor='banner-title' error={errors.title?.message}>
            <Input id='banner-title' {...form.register('title')} />
          </FormField>
          <FormField label='Subtitle' htmlFor='banner-subtitle' error={errors.subtitle?.message}>
            <Input id='banner-subtitle' {...form.register('subtitle')} />
          </FormField>
          <FormField
            label='Image URL'
            htmlFor='banner-image'
            error={errors.imageUrl?.message}
            description='https:// URL or a local /path'
          >
            <div className='flex items-center gap-3'>
              <Input id='banner-image' placeholder='https://...' {...form.register('imageUrl')} />
              <ImagePreview src={imageUrl} name={title || 'Banner'} className='h-12 w-20' />
            </div>
          </FormField>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField
              label='Link'
              htmlFor='banner-link'
              error={errors.linkUrl?.message}
              description='Local path, e.g. /game/mlbb'
            >
              <Input id='banner-link' placeholder='/game/mlbb' {...form.register('linkUrl')} />
            </FormField>
            <FormField label='Button text' htmlFor='banner-button' error={errors.buttonText?.message}>
              <Input id='banner-button' placeholder='Top up now' {...form.register('buttonText')} />
            </FormField>
          </div>
          <Controller
            control={form.control}
            name='active'
            render={({ field }) => (
              <div className='flex items-center gap-2'>
                <Switch id='banner-active' checked={field.value ?? true} onCheckedChange={field.onChange} />
                <Label htmlFor='banner-active'>Active</Label>
              </div>
            )}
          />

          <DialogFooter>
            <Button type='button' variant='outline' disabled={isSubmitting} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting && <Loader2 className='animate-spin' />}
              {banner ? 'Save banner' : 'Add banner'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default BannerFormDialog;
