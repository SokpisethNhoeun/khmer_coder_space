"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/client/fetcher";

export type SlugStatus = "idle" | "checking" | "available" | "taken" | "error";

/** Debounced (400 ms) live check: GET /api/reseller/check-slug?slug= → { available, reason }. */
export function useSlugCheck(rawSlug: string): { status: SlugStatus; reason: string | null } {
  const slug = rawSlug.trim().toLowerCase();
  const [state, setState] = useState<{ slug: string; status: SlugStatus; reason: string | null }>({
    slug: "",
    status: "idle",
    reason: null,
  });

  useEffect(() => {
    if (slug.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState({ slug, status: "checking", reason: null });
      apiGet<{ available: boolean; reason?: string }>(`/api/reseller/check-slug?slug=${encodeURIComponent(slug)}`, {
        signal: controller.signal,
        silent: true,
      })
        .then((r) => {
          setState({
            slug,
            status: r.available ? "available" : "taken",
            reason: r.available ? null : (r.reason ?? "This subdomain is not available"),
          });
        })
        .catch((e: unknown) => {
          if (controller.signal.aborted) return;
          setState({ slug, status: "error", reason: e instanceof Error ? e.message : "Could not check the subdomain" });
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug]);

  if (slug.length < 3) return { status: "idle", reason: null };
  if (state.slug !== slug) return { status: "checking", reason: null };
  return { status: state.status, reason: state.reason };
}
