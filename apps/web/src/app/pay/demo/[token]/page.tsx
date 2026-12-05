import { notFound } from "next/navigation";
import { SearchX } from "lucide-react";
import { z } from "zod";
import { getPaymentByToken, type PayPageView } from "@shop/core";
import { PayDemoView } from "@/components/store/checkout/PayDemoView";
import { Card, CardContent } from "@/components/ui/card";
import { isMainHost } from "@/lib/store";

export const dynamic = "force-dynamic";

const Token = z.string().trim().min(10).max(200);

function PaymentNotFound() {
  return (
    <Card className="w-full max-w-md">
      <CardContent className="flex flex-col items-center gap-2 py-6 text-center">
        <SearchX className="size-10 text-muted-foreground" aria-hidden />
        <p className="text-lg font-semibold">Payment not found</p>
        <p className="text-sm text-muted-foreground">This payment link is invalid or no longer available.</p>
      </CardContent>
    </Card>
  );
}

export default async function PayDemoPage({ params }: { params: Promise<{ token: string }> }) {
  if (!(await isMainHost())) notFound();

  const parsed = Token.safeParse((await params).token);
  if (!parsed.success) return <PaymentNotFound />;
  const token = parsed.data;

  let view: PayPageView;
  try {
    view = await getPaymentByToken(token);
  } catch {
    return <PaymentNotFound />;
  }

  return <PayDemoView view={view} token={token} />;
}
