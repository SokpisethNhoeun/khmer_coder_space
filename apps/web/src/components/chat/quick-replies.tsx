"use client";
/** Quick-reply chips (§6): navigation via useStorePath, everything else is sent as a chat message. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAui } from "@assistant-ui/react";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import type { QuickRepliesArgs } from "./types";

type Reply = QuickRepliesArgs["replies"][number];

const MAX_LEN = 200;

const MENU_PATHS: Record<string, string> = {
  orders: "/orders",
  account: "/account",
  games: "/games",
};

function clean(value: string | undefined): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v.length > 0 && v.length <= MAX_LEN ? v : null;
}

type Resolved = { kind: "navigate"; path: string } | { kind: "send"; text: string } | null;

function resolve(reply: Reply): Resolved {
  const label = clean(reply.label);
  const action = clean(reply.action) ?? "";
  const send: Resolved = label ? { kind: "send", text: label } : null;

  const sep = action.indexOf(":");
  const prefix = sep === -1 ? action : action.slice(0, sep);
  const value = sep === -1 ? "" : action.slice(sep + 1).trim();

  switch (prefix) {
    case "buy": {
      if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) return send;
      return { kind: "navigate", path: `/?product=${encodeURIComponent(value)}` };
    }
    case "menu": {
      const path = MENU_PATHS[value];
      return path ? { kind: "navigate", path } : send;
    }
    case "ask": {
      const text = clean(value);
      return text ? { kind: "send", text } : send;
    }
    default:
      return send;
  }
}

export function QuickReplies({ replies }: QuickRepliesArgs) {
  const router = useRouter();
  const href = useStorePath();
  const aui = useAui();
  const [used, setUsed] = useState(false);

  const list = Array.isArray(replies) ? replies.filter((r) => clean(r?.label)) : [];
  if (list.length === 0) return null;

  function onPick(reply: Reply) {
    const target = resolve(reply);
    if (!target) return;
    if (target.kind === "navigate") {
      router.push(href(target.path));
      return;
    }
    setUsed(true);
    aui.thread().append({ role: "user", content: [{ type: "text", text: target.text }] });
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((reply, i) => (
        <Button
          key={`${reply.action}-${i}`}
          type="button"
          size="sm"
          variant="outline"
          disabled={used}
          onClick={() => onPick(reply)}
          className="h-auto max-w-full py-1 whitespace-normal text-left"
        >
          {reply.label}
        </Button>
      ))}
    </div>
  );
}
