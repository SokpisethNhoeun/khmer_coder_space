"use client";
/**
 * Tool UIs for the shop chat (assistant-ui 0.15 toolkit API, §6/§13).
 * Both tools are render-only: the adapter emits complete tool-call parts (result already set) and the
 * client never executes anything, so they are declared as `type: "backend"` with `display: "standalone"`.
 * Wire with `Tools({ toolkit: shopToolkit })` on the runtime provider.
 */
import type { ToolCallMessagePartProps, Toolkit } from "@assistant-ui/react";
import { ApprovalCard } from "./approval-card";
import { QuickReplies } from "./quick-replies";
import { APPROVAL_TOOL, QUICK_REPLIES_TOOL, type ApprovalArgs, type QuickRepliesArgs } from "./types";

function isApprovalArgs(a: unknown): a is ApprovalArgs {
  if (!a || typeof a !== "object") return false;
  const { actionId, summary } = a as Record<string, unknown>;
  return (
    typeof actionId === "string" &&
    actionId.length > 0 &&
    actionId.length <= 100 &&
    typeof summary === "string" &&
    summary.length <= 2000
  );
}

function isQuickRepliesArgs(a: unknown): a is QuickRepliesArgs {
  if (!a || typeof a !== "object") return false;
  const { replies } = a as Record<string, unknown>;
  return (
    Array.isArray(replies) &&
    replies.every(
      (r) =>
        !!r &&
        typeof r === "object" &&
        typeof (r as Record<string, unknown>).label === "string" &&
        typeof (r as Record<string, unknown>).action === "string",
    )
  );
}

function ApprovalToolUI({ args }: ToolCallMessagePartProps<ApprovalArgs, unknown>) {
  if (!isApprovalArgs(args)) return null;
  return <ApprovalCard actionId={args.actionId} summary={args.summary} />;
}

function QuickRepliesToolUI({ args }: ToolCallMessagePartProps<QuickRepliesArgs, unknown>) {
  if (!isQuickRepliesArgs(args)) return null;
  return <QuickReplies replies={args.replies} />;
}

export const shopToolkit: Toolkit = {
  [APPROVAL_TOOL]: {
    type: "backend",
    display: "standalone",
    render: ApprovalToolUI,
  },
  [QUICK_REPLIES_TOOL]: {
    type: "backend",
    display: "standalone",
    render: QuickRepliesToolUI,
  },
};
