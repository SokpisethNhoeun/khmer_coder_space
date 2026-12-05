import { FormSkeleton, LoadingRegion } from "@/components/skeletons";

/** /dashboard/contact: header + contact form card (Telegram / WhatsApp, phone). */
export default function ContactLoading() {
  return (
    <LoadingRegion label="Loading contact" className="p-4 md:p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Contact</h1>
        <p className="text-muted-foreground text-sm">Shown in your store footer. Leave a field empty to hide it.</p>
      </div>
      <FormSkeleton fields={2} />
    </LoadingRegion>
  );
}
