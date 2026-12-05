"use client";
/** Approval card for an AI write action (§6, §8): Approve / Cancel → POST actionEndpoint(actionId). */
import { useState } from "react";
import { Check, CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import type { AiDecisionResponse } from "@shop/core/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { apiPost, FetchError } from "@/lib/client/fetcher";
import { useChatConfig } from "./chat-context";
import type { ApprovalArgs } from "./types";
import { PaymentCard } from "./payment-card";

type Decision = "approve" | "reject";

type ApprovalState =
  | { kind: "idle"; error?: string }
  | { kind: "sending"; decision: Decision }
  | { kind: "done"; decision: Decision; response: AiDecisionResponse };

export function ApprovalCard({ actionId, summary }: ApprovalArgs) {
  const { actionEndpoint } = useChatConfig();
  const [state, setState] = useState<ApprovalState>({ kind: "idle" });

  async function decide(decision: Decision) {
    if (state.kind !== "idle") return;
    setState({ kind: "sending", decision });
    try {
      const response = await apiPost<AiDecisionResponse>(actionEndpoint(actionId), { decision }, { silent: true });
      setState({ kind: "done", decision, response });
    } catch (e) {
      const message = e instanceof FetchError ? e.message : "Something went wrong";
      setState({ kind: "idle", error: message });
    }
  }

  const sending = state.kind === "sending";
  const attachments = state.kind === "done" ? state.response.attachments : undefined;
  const paymentId = attachments?.paymentId;

  return (
    <div className="flex flex-col gap-2">
      <Card size="sm" className="rounded-lg">
        <CardContent className="text-sm whitespace-pre-wrap">{summary}</CardContent>

        {state.kind === "done" ? (
          <CardContent>
            <DecisionLine decision={state.decision} response={state.response} />
          </CardContent>
        ) : (
          <>
            {state.kind === "idle" && state.error ? (
              <CardContent className="text-sm text-muted-foreground">{state.error}</CardContent>
            ) : null}
            <CardFooter className="gap-2 pb-(--card-spacing)">
              <Button size="sm" disabled={sending} onClick={() => void decide("approve")}>
                {sending && state.decision === "approve" ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Check aria-hidden />
                )}
                Approve
              </Button>
              <Button size="sm" variant="outline" disabled={sending} onClick={() => void decide("reject")}>
                {sending && state.decision === "reject" ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <X aria-hidden />
                )}
                Cancel
              </Button>
            </CardFooter>
          </>
        )}
      </Card>

      {attachments && paymentId ? <PaymentCard attachments={{ ...attachments, paymentId }} /> : null}
    </div>
  );
}

function DecisionLine({ decision, response }: { decision: Decision; response: AiDecisionResponse }) {
  if (decision === "reject") {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <X className="size-4" aria-hidden />
        <span>Cancelled</span>
      </p>
    );
  }
  if (response.ok) {
    return (
      <p className="flex items-start gap-2 text-sm">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
        <span>{response.message}</span>
      </p>
    );
  }
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{response.message}</span>
    </p>
  );
}
