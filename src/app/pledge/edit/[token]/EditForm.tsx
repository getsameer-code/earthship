"use client";

import { useActionState, useState } from "react";
import { inr } from "@/lib/config";
import type { Tier } from "@/db/schema";
import { updateMyPledge, type EditState } from "./actions";

export default function EditForm({
  token, tiers, tier: initialTier, amount, message,
}: { token: string; tiers: Tier[]; tier: string; amount: number; message: string }) {
  const [state, action, pending] = useActionState<EditState, FormData>(updateMyPledge.bind(null, token), {});
  const [tier, setTier] = useState(initialTier);
  const [dirty, setDirty] = useState(false);
  const justSaved = state.saved && !dirty && !pending;
  const custom = tiers.find((t) => t.id === tier && t.custom);

  return (
    <form action={(fd) => { setDirty(false); action(fd); }} onChange={() => setDirty(true)} className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="label">Membership</legend>
        {tiers.map((t) => (
          <label key={t.id} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${tier === t.id ? "border-accent bg-card" : "border-line"}`}>
            <input type="radio" name="tier" value={t.id} checked={tier === t.id} onChange={() => setTier(t.id)} className="mt-1" />
            <span>
              <span className="font-semibold">{t.name} · {t.custom ? `from ${inr(t.amountInr)}` : inr(t.amountInr)}</span>
              <span className="block text-sm text-muted">{t.blurb}</span>
            </span>
          </label>
        ))}
        {custom && (
          <div>
            <label className="label" htmlFor="amount">Amount (₹)</label>
            <input id="amount" name="amount" type="number" min={1000} step={1000} required defaultValue={amount} className="input" />
          </div>
        )}
      </fieldset>
      <div>
        <label className="label" htmlFor="message">Anything you&apos;d like us to know? (optional)</label>
        <textarea id="message" name="message" rows={3} defaultValue={message} className="input" />
      </div>
      {state.error && <p role="alert" className="rounded-lg border border-red-400 p-3 text-sm text-red-600">{state.error}</p>}
      {justSaved && (
        <p role="status" className="rounded-lg border border-green-500 bg-green-50 p-3 text-sm text-green-800">
          ✓ Your changes are saved. Thank you!
        </p>
      )}
      <button className={`btn ${justSaved ? "!bg-green-600" : ""}`} disabled={pending} aria-busy={pending}>
        {pending ? (
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            Saving…
          </span>
        ) : justSaved ? "✓ Saved" : "Save changes"}
      </button>
    </form>
  );
}
