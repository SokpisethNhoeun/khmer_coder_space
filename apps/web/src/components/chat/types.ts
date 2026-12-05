/** Shared chat contracts (WP8). Tool-call part names + args produced by the adapter and rendered by tool-ui. */
import type { AiChatResponse } from "@shop/core/client";

export type ChatSuggestion = { label: string; prompt: string };

export type ChatPanelProps = {
  /** "/api/ai/chat" | "/api/admin/ai/chat" | "/api/reseller/ai/chat" */
  chatEndpoint: string;
  actionEndpoint: (id: string) => string;
  title: string;
  welcome?: string;
  suggestions?: ChatSuggestion[];
  /** dock = storefront right panel (opened from the FAB); page = admin/dashboard assistant page */
  variant?: "dock" | "page";
};

export type ChatDockProps = {
  storeName: string;
  loggedIn: boolean;
  welcome?: string;
};

/** Tool name of the approval card part. */
export const APPROVAL_TOOL = "approval";
/** Tool name of the quick-replies part. */
export const QUICK_REPLIES_TOOL = "quick_replies";

/** args of the `approval` tool-call part (one per pending action). */
export type ApprovalArgs = { actionId: string; summary: string };
/** args of the `quick_replies` tool-call part. */
export type QuickRepliesArgs = { replies: AiChatResponse["quickReplies"] };
