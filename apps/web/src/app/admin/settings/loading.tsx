import PageContainer from '@/components/layout/page-container';
import { FormSkeleton, LoadingRegion } from '@/components/skeletons';

/** /admin/settings: shop settings form (2-column grid) + main store contact form (mirrors SettingsView). */
export default function AdminSettingsLoading() {
  return (
    <PageContainer pageTitle='Settings' pageDescription='Platform settings and the main store contact.'>
      <LoadingRegion label='Loading settings' className='flex max-w-3xl flex-col gap-4'>
        <FormSkeleton fields={6} columns={2} />
        <FormSkeleton fields={2} />
      </LoadingRegion>
    </PageContainer>
  );
}
