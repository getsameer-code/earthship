import type { Tier } from "@/db/schema";

export type PledgeChange = { tier: Tier; amountInr: number; message: string | null };

/**
 * Validates an edited pledge form against the tiers allowed for this editor.
 * Admins may set any amount; pledgers get the tier's price unless it's a
 * "name your own" tier (or they keep the tier they already have).
 */
export function readPledgeChange(
  fd: FormData,
  allowed: Tier[],
  opts: { admin: boolean; current: { tier: string; amountInr: number } },
): PledgeChange | { error: string } {
  const tier = allowed.find((t) => t.id === fd.get("tier"));
  if (!tier) return { error: "Please choose a membership option" };

  let amountInr: number;
  if (opts.admin || tier.custom) {
    amountInr = Math.round(Number(fd.get("amount")));
    const min = opts.admin ? 1 : 1000;
    if (!Number.isFinite(amountInr) || amountInr < min) {
      return { error: opts.admin ? "Invalid amount" : "Amount looks too low" };
    }
    if (amountInr > 1_000_000_000) return { error: "Amount looks too high" };
  } else {
    // fixed tier: unchanged tier keeps what was pledged, a new tier takes its current price
    amountInr = tier.id === opts.current.tier ? opts.current.amountInr : tier.amountInr;
  }

  const message = String(fd.get("message") ?? "").trim().slice(0, 2000) || null;
  return { tier, amountInr, message };
}
