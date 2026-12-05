"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useStorePath } from "@/lib/client/store-path";

/** Top-bar search → /games?q=… (the games page matches name + aliases). */
export function StoreSearch() {
  const router = useRouter();
  const href = useStorePath();
  const [q, setQ] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const term = q.trim().slice(0, 60);
    router.push(href(term ? `/games?q=${encodeURIComponent(term)}` : "/games"));
  }

  return (
    <form onSubmit={onSubmit} role="search" className="relative w-full max-w-md">
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search games (ml, ff, pubg)"
        aria-label="Search games"
        className="pl-8"
        maxLength={60}
      />
    </form>
  );
}
