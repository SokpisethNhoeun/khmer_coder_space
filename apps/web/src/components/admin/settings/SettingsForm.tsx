'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { sileo } from 'sileo';
import type { z } from 'zod';
import { SettingsInput, type SettingsView } from '@shop/core/client';
import { FormField } from '@/components/admin/FormField';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { fetcher } from '@/lib/client/fetcher';

type SettingsValues = z.input<typeof SettingsInput>;

/** Platform settings (§4.7): shop + merchant name, reseller markup limits, deposit, minimum withdrawal. */
export function SettingsForm({ initial }: { initial: SettingsView }) {
  const router = useRouter();
  const form = useForm<SettingsValues, unknown, SettingsInput>({
    resolver: zodResolver(SettingsInput),
    defaultValues: {
      shopName: initial.shopName,
      merchantName: initial.merchantName,
      defaultMarkupPercent: initial.defaultMarkupPercent,
      maxMarkupPercent: initial.maxMarkupPercent,
      resellerDeposit: initial.resellerDeposit,
      minWithdrawal: initial.minWithdrawal
    }
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  async function onSubmit(values: SettingsInput) {
    try {
      const saved = await fetcher<SettingsView>('/api/admin/settings', { method: 'PATCH', body: values });
      form.reset({
        shopName: saved.shopName,
        merchantName: saved.merchantName,
        defaultMarkupPercent: saved.defaultMarkupPercent,
        maxMarkupPercent: saved.maxMarkupPercent,
        resellerDeposit: saved.resellerDeposit,
        minWithdrawal: saved.minWithdrawal
      });
      sileo.success({ title: 'Settings saved' });
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <Card className='shadow-none'>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className='text-base font-semibold'>Shop settings</CardTitle>
          <CardDescription>Names, reseller markup limits and money rules.</CardDescription>
        </CardHeader>
        <CardContent className='grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2'>
          <FormField label='Shop name' htmlFor='shopName' error={errors.shopName?.message}>
            <Input id='shopName' {...form.register('shopName')} />
          </FormField>
          <FormField
            label='Merchant name'
            htmlFor='merchantName'
            error={errors.merchantName?.message}
            description='Shown on the payment page.'
          >
            <Input id='merchantName' {...form.register('merchantName')} />
          </FormField>
          <FormField
            label='Default markup (%)'
            htmlFor='defaultMarkupPercent'
            error={errors.defaultMarkupPercent?.message}
            description='Reseller price when no custom price is set.'
          >
            <Input
              id='defaultMarkupPercent'
              type='number'
              inputMode='numeric'
              min={0}
              max={100}
              step={1}
              {...form.register('defaultMarkupPercent', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            label='Maximum markup (%)'
            htmlFor='maxMarkupPercent'
            error={errors.maxMarkupPercent?.message}
            description='Must be at least the default markup.'
          >
            <Input
              id='maxMarkupPercent'
              type='number'
              inputMode='numeric'
              min={0}
              max={200}
              step={1}
              {...form.register('maxMarkupPercent', { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            label='Reseller deposit (USD)'
            htmlFor='resellerDeposit'
            error={errors.resellerDeposit?.message}
            description='Paid once to open a reseller store.'
          >
            <Input id='resellerDeposit' inputMode='decimal' placeholder='10.00' {...form.register('resellerDeposit')} />
          </FormField>
          <FormField
            label='Minimum withdrawal (USD)'
            htmlFor='minWithdrawal'
            error={errors.minWithdrawal?.message}
          >
            <Input id='minWithdrawal' inputMode='decimal' placeholder='5.00' {...form.register('minWithdrawal')} />
          </FormField>
        </CardContent>
        <CardFooter className='pt-4'>
          <Button type='submit' disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Loader2 className='animate-spin' />}
            Save settings
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default SettingsForm;
