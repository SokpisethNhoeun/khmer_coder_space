"use client";
/**
 * WP8 ChatDock — storefront AI chat (§1.2): closed by default, FAB bottom-right, docked panel when open.
 * Desktop (lg+): in-flow third column, 360px, sticky full height. Mobile: full-screen overlay.
 * ONE responsive element; closing only hides it, so the ChatPanel (runtime, thread, approval/payment
 * card state) mounts on first open and is never unmounted.
 */
import { useState } from "react";
import Link from "next/link";
import { Bot, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStorePath } from "@/lib/client/store-path";
import { cn } from "@/lib/utils";
import { ChatPanel } from "./ChatPanel";
import type { ChatDockProps, ChatSuggestion } from "./types";

export type { ChatDockProps } from "./types";

const CHAT_ENDPOINT = "/api/ai/chat";

/** Stable module-level function so the panel config never changes identity. */
function actionEndpoint(id: string): string {
  return `/api/ai/actions/${id}`;
}

const CUSTOMER_SUGGESTIONS: ChatSuggestion[] = [
  { label: "Popular games", prompt: "Which games are popular right now?" },
  { label: "Prices", prompt: "Show me the prices for Mobile Legends diamonds." },
  { label: "My orders", prompt: "Show my recent orders." },
  { label: "How to pay", prompt: "How do I pay for an order?" },
];

export function ChatDock({ storeName, loggedIn, welcome }: ChatDockProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  function openPanel() {
    setMounted(true);
    setOpen(true);
  }

  return (
    <>
      {!open && (
        <Button
          type="button"
          onClick={openPanel}
          className="fixed right-4 bottom-20 z-40 h-10 gap-2 rounded-full px-4 md:bottom-6"
        >
          <Bot className="size-[18px]" aria-hidden />
          Ask AI
        </Button>
      )}

      {mounted && (
        <aside
          aria-label="AI Assistant"
          aria-hidden={!open}
          className={cn(
            "bg-background fixed inset-0 z-50 flex-col",
            "lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-[360px] lg:shrink-0 lg:border-l",
            open ? "flex" : "hidden",
          )}
        >
          <div className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <Bot className="size-[18px]" aria-hidden />
            <span className="text-sm font-semibold">AI Assistant</span>
            <span className="size-2 rounded-full bg-green-500" aria-label="Online" />
            <span className="text-muted-foreground ml-1 truncate text-xs">English / ខ្មែរ</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="ml-auto"
              aria-label="Close AI Assistant"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="min-h-0 flex-1">
            {loggedIn ? (
              <ChatPanel
                variant="dock"
                chatEndpoint={CHAT_ENDPOINT}
                actionEndpoint={actionEndpoint}
                title="AI Assistant"
                welcome={
                  welcome ??
                  `Hi! I'm the ${storeName} assistant. Ask about games, prices or your orders.`
                }
                suggestions={CUSTOMER_SUGGESTIONS}
              />
            ) : (
              <LoggedOutBody />
            )}
          </div>
        </aside>
      )}
    </>
  );
}

function LoggedOutBody() {
  const href = useStorePath();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-muted-foreground text-sm">Log in to chat</p>
      <Button nativeButton={false} render={<Link href={href("/login")} />}>
        Log in
      </Button>
    </div>
  );
}
