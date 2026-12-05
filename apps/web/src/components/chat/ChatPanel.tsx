"use client";
/**
 * WP8 ChatPanel — one AI chat (assistant-ui LocalRuntime) for storefront dock and staff assistant pages.
 * Runtime + toolkit tool UIs + per-panel config (action endpoint) live here; the dock reuses this component.
 */
import { useMemo } from "react";
import {
  AssistantRuntimeProvider,
  AuiConfig,
  Tools,
  useAui,
  useLocalRuntime,
} from "@assistant-ui/react";
import { Bot } from "lucide-react";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { makeShopAdapter } from "./adapter";
import { ChatConfigProvider } from "./chat-context";
import { shopToolkit } from "./tool-ui";
import type { ChatPanelProps, ChatSuggestion } from "./types";

export type { ChatPanelProps } from "./types";

export function ChatPanel({
  chatEndpoint,
  actionEndpoint,
  title,
  welcome,
  suggestions,
  variant = "page",
}: ChatPanelProps) {
  const adapter = useMemo(() => makeShopAdapter(chatEndpoint), [chatEndpoint]);
  const runtime = useLocalRuntime(adapter);
  const config = useMemo(() => AuiConfig({ tools: Tools({ toolkit: shopToolkit }) }), []);
  const chatConfig = useMemo(() => ({ actionEndpoint, variant }), [actionEndpoint, variant]);

  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <ChatConfigProvider value={chatConfig}>
        <div
          className={cn(
            "bg-background flex min-h-0 flex-col overflow-hidden",
            variant === "page" ? "h-[calc(100dvh-8rem)] rounded-lg border" : "h-full",
          )}
        >
          {variant === "page" && (
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <Bot className="size-[18px]" aria-hidden />
              <h2 className="text-base font-semibold">{title}</h2>
            </div>
          )}
          <div className="min-h-0 flex-1">
            <ChatPanelBody welcome={welcome} suggestions={suggestions} />
          </div>
        </div>
      </ChatConfigProvider>
    </AssistantRuntimeProvider>
  );
}

/** Thread with the panel's own welcome + suggestion chips (one source for the empty state). */
export function ChatPanelBody({
  welcome,
  suggestions,
}: {
  welcome?: string;
  suggestions?: ChatSuggestion[];
}) {
  const Welcome = useMemo(() => {
    function ChatWelcome() {
      return <ChatEmptyState welcome={welcome} suggestions={suggestions} />;
    }
    return ChatWelcome;
  }, [welcome, suggestions]);
  const components = useMemo(() => ({ Welcome }), [Welcome]);

  return <Thread components={components} />;
}

function ChatEmptyState({
  welcome,
  suggestions,
}: {
  welcome?: string;
  suggestions?: ChatSuggestion[];
}) {
  const aui = useAui();
  return (
    <div className="mb-4 flex flex-col gap-3">
      <p className="text-muted-foreground text-sm">{welcome ?? "How can I help you today?"}</p>
      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Button
              key={s.label}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => aui.thread().append(s.prompt)}
            >
              {s.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
