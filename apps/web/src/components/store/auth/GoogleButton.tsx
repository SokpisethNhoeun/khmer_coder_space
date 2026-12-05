import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldSeparator } from "@/components/ui/field";

/**
 * "Continue with Google": a plain <a> (full page load) to the ABSOLUTE start URL built on the server
 * (`PUBLIC_WEB_URL/api/oauth/google/start?...`) so the state cookie is set on the callback's host (§4.11).
 */
export function GoogleButton({ href }: { href: string }) {
  return (
    <>
      <Button variant="outline" className="w-full" nativeButton={false} render={<a href={href} />}>
        <LogIn className="size-4" />
        Continue with Google
      </Button>
      <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">or</FieldSeparator>
    </>
  );
}
