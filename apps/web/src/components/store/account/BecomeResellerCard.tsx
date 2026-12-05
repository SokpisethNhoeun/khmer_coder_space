import { Store } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * §4.13 entry point — MAIN STORE ONLY (caller decides). /reseller/upgrade is a main-host page,
 * so this is a plain <a> (full page load, no store base), never <Link>.
 */
export function BecomeResellerCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="size-4" />
          Become a reseller
        </CardTitle>
        <CardDescription>Open your own top-up store with your brand and prices.</CardDescription>
      </CardHeader>
      <CardContent>
        <a href="/reseller/upgrade" className={buttonVariants({ variant: "default" })}>
          Become a reseller
        </a>
      </CardContent>
    </Card>
  );
}
