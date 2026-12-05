"use client";
/** Per-panel chat config for tool UIs (the toolkit is static; the action endpoint differs per area). */
import { createContext, useContext, type ReactNode } from "react";

export type ChatConfig = {
  actionEndpoint: (id: string) => string;
  variant: "dock" | "page";
};

const ChatConfigContext = createContext<ChatConfig | null>(null);

export function ChatConfigProvider({ value, children }: { value: ChatConfig; children: ReactNode }) {
  return <ChatConfigContext.Provider value={value}>{children}</ChatConfigContext.Provider>;
}

export function useChatConfig(): ChatConfig {
  const ctx = useContext(ChatConfigContext);
  if (!ctx) throw new Error("useChatConfig must be used inside <ChatConfigProvider>");
  return ctx;
}
