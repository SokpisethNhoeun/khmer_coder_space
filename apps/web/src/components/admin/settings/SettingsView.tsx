'use client';

import type { ContactInput, SettingsView as SettingsData } from '@shop/core/client';
import { ContactForm } from '@/components/admin/ContactForm';
import { SettingsForm } from './SettingsForm';

export type SettingsViewProps = {
  settings: SettingsData;
  contact: ContactInput;
};

/** Settings page body: platform settings + main-store footer contact (§4.12). */
export function SettingsView({ settings, contact }: SettingsViewProps) {
  return (
    <div className='flex max-w-3xl flex-col gap-4'>
      <SettingsForm initial={settings} />
      <ContactForm
        endpoint='/api/admin/contact'
        initial={contact}
        title='Main store contact'
        description='Shown in the main store footer. Leave a field empty to hide it.'
      />
    </div>
  );
}

export default SettingsView;
