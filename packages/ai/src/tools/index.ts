/**
 * Allow-listed tools per role (§8 Tools). Exactly these — nothing else is ever exposed to the model.
 * Customer: list_games, list_packages, recommend_packages, my_orders, order_status, create_order, request_human_help, suggest_replies
 * Admin:    sales_summary, top_products, list_orders, find_suspicious_orders, list_resellers, list_withdrawals, list_products,
 *           propose_base_price, propose_new_product, propose_toggle_product, propose_store_status, propose_broadcast
 * Reseller: sales_summary, top_products, list_orders, wallet_summary, list_my_prices, propose_price, propose_branding, propose_broadcast
 */
import type { ToolSet } from "ai";
import type { ActorType, AnyToolDef, ToolCtx, TurnState } from "../types";
import { buildTools } from "./registry";
import { customerTools } from "./customer";
import { adminTools } from "./admin";
import { resellerTools } from "./reseller";
import { suggestRepliesTool } from "./suggest";

const BY_ROLE: Record<ActorType, AnyToolDef[]> = {
  CUSTOMER: [...customerTools, suggestRepliesTool],
  ADMIN: adminTools,
  RESELLER: resellerTools,
};

/** Tool definitions allowed for a role. */
export function toolsFor(actorType: ActorType): AnyToolDef[] {
  return BY_ROLE[actorType];
}

/** One allow-listed tool by name for a role (approval re-validation), or null. */
export function findTool(actorType: ActorType, name: string): AnyToolDef | null {
  return BY_ROLE[actorType].find((d) => d.name === name) ?? null;
}

/** AI SDK tool set for this turn (scope from ctx). */
export function buildActorTools(ctx: ToolCtx, turn: TurnState): ToolSet {
  return buildTools(toolsFor(ctx.actorType), ctx, turn);
}

export { defineTool, buildTools, buildToolCtx, actorIdOf, createPendingAction, PENDING_ACTION_TTL_MS } from "./registry";
