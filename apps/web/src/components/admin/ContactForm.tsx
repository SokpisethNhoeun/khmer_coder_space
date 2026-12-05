'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Phone, Send } from 'lucide-react';
import { sileo } from 'sileo';
import type { z } from 'zod';
import { ContactInput } from '@shop/core/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/admin/FormField';
import { fetcher } from '@/lib/client/fetcher';

type ContactValues = z.input<typeof ContactInput>;

export type ContactFormProps = {
  /** PATCH endpoint: "/api/admin/contact" or "/api/reseller/contact". */
  endpoint: string;
  initial: ContactInput;
  title?: string;
  description?: string;
};

/** Store footer contact (§4.12): Telegram/WhatsApp + phone. Empty clears a value. */
export function ContactForm({
  endpoint,
  initial,
  title = 'Contact',
  description = 'Shown in the store footer. Leave a field empty to hide it.'
}: ContactFormProps) {
  const router = useRouter();
  const form = useForm<ContactValues, unknown, ContactInput>({
    resolver: zodResolver(ContactInput),
    defaultValues: {
      contactTelegram: initial.contactTelegram ?? '',
      contactPhone: initial.contactPhone ?? ''
    }
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ContactInput) {
    const body: ContactInput = {
      contactTelegram: values.contactTelegram ?? '',
      contactPhone: values.contactPhone ?? ''
    };
    try {
      await fetcher<unknown>(endpoint, { method: 'PATCH', body });
      form.reset(body);
      sileo.success({ title: 'Contact saved' });
      router.refresh();
    } catch {
      // fetcher already showed the error toast
    }
  }

  return (
    <Card className='shadow-none'>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className='text-base font-semibold'>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-4 pt-4'>
          <FormField
            label='Telegram / WhatsApp'
            htmlFor='contactTelegram'
            error={errors.contactTelegram?.message}
          >
            <div className='relative'>
              <Send className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
              <Input
                id='contactTelegram'
                className='pl-8'
                placeholder='@yourshop or +855 12 345 678'
                {...form.register('contactTelegram')}
              />
            </div>
          </FormField>
          <FormField label='Phone' htmlFor='contactPhone' error={errors.contactPhone?.message}>
            <div className='relative'>
              <Phone className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
              <Input
                id='contactPhone'
                className='pl-8'
                inputMode='tel'
                placeholder='+855 12 345 678'
                {...form.register('contactPhone')}
              />
            </div>
          </FormField>
        </CardContent>
        <CardFooter className='pt-4'>
          <Button type='submit' disabled={isSubmitting}>
            {isSubmitting && <Loader2 className='animate-spin' />}
            Save contact
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export default ContactForm;
