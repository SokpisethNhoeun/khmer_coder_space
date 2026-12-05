'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { sileo } from 'sileo';
import type { z } from 'zod';
import { type AdminProductRow, ProductInput } from '@shop/core/client';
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
import { fetcher } from '@/lib/client/fetcher';

/** Form shape = ProductInput without gameId (the game comes from the page, added on submit). */
const ProductForm = ProductInput.omit({ gameId: true });
type ProductValues = z.input<typeof ProductForm>;
type ProductOutput = z.output<typeof ProductForm>;

function toValues(p: AdminProductRow | null, nextSortOrder: number): ProductValues {
  return {
    name: p?.name ?? '',
    basePrice: p?.basePrice ?? '',
    active: p?.active ?? true,
    sortOrder: p?.sortOrder ?? nextSortOrder
  };
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gameId: string;
  /** null = create. */
  product: AdminProductRow | null;
  nextSortOrder: number;
};

/** Create / edit a package. Prices stay strings ("1.65") end to end. */
export function ProductFormDialog({ open, onOpenChange, gameId, product, nextSortOrder }: Props) {
  const router = useRouter();
  const form = useForm<ProductValues, unknown, ProductOutput>({
    resolver: zodResolver(ProductForm),
    defaultValues: toValues(product, nextSortOrder)
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (open) form.reset(toValues(product, nextSortOrder));
  }, [open, product, nextSortOrder, form]);

  async function submit(values: ProductOutput) {
    try {
      if (product) {
        await fetcher<AdminProductRow>(`/api/admin/products/${product.id}`, { method: 'PATCH', body: values });
        sileo.success({ title: 'Package saved' });
      } else {
        await fetcher<AdminProductRow>('/api/admin/products', { method: 'POST', body: { ...values, gameId } });
        sileo.success({ title: 'Package added' });
      }
      onOpenChange(false);
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={form.handleSubmit(submit)} noValidate className='flex flex-col gap-4'>
          <DialogHeader>
            <DialogTitle>{product ? 'Edit package' : 'Add package'}</DialogTitle>
            <DialogDescription>Packages are never deleted. Turn off Active to hide one.</DialogDescription>
          </DialogHeader>

          <FormField label='Name' htmlFor='product-name' error={errors.name?.message}>
            <Input id='product-name' placeholder='86 Diamonds' {...form.register('name')} />
          </FormField>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField
              label='Base price (USD)'
              htmlFor='product-price'
              error={errors.basePrice?.message}
              description='Main store price; resellers mark up from it.'
            >
              <Input id='product-price' inputMode='decimal' placeholder='1.65' {...form.register('basePrice')} />
            </FormField>
            <FormField label='Sort order' htmlFor='product-sort' error={errors.sortOrder?.message}>
              <Input
                id='product-sort'
                type='number'
                min={0}
                max={10000}
                {...form.register('sortOrder', { valueAsNumber: true })}
              />
            </FormField>
          </div>
          <Controller
            control={form.control}
            name='active'
            render={({ field }) => (
              <div className='flex items-center gap-2'>
                <Switch id='product-active' checked={field.value ?? true} onCheckedChange={field.onChange} />
                <Label htmlFor='product-active'>Active</Label>
              </div>
            )}
          />

          <DialogFooter>
            <Button type='button' variant='outline' disabled={isSubmitting} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting && <Loader2 className='animate-spin' />}
              {product ? 'Save package' : 'Add package'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default ProductFormDialog;
