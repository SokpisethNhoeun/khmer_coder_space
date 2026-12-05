/**
 * Client-safe entry ("@shop/core/client"): types, zod schemas, presets, host helpers, errors.
 * Never imports @shop/db or node-only modules, so it can be used in "use client" components.
 */
export * from "./errors";
export * from "./types";
export * from "./presets";
export * from "./tenant";
