"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Footprint } from "@/lib/footprint";
import { PART_NAMES, WHAT_IFS, type Values } from "@/lib/footprint-form";
import { tryChange } from "./actions";

const amount = (x: { value: number | null; state: string }) =>
  x.value == null ? "Not counted" : `${x.state === "known" ? "" : "at least "}${x.value.toFixed(2)} ac`;

function Rows({ title, items }: { title: string; items: { key: string; name: string; value: number | null; state: string; whatItMeans?: string }[] }) {
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 divide-y divide-line">
        {items.map((i) => (
          <li key={i.key} className="py-2 text-sm">
            <div className="flex justify-between gap-4">
              <span>{i.name}</span>
              <span className="whitespace-nowrap font-semibold">{amount(i)}</span>
            </div>
            {i.whatItMeans && <p className="mt-1 text-xs text-muted">{i.whatItMeans}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Result({ result: r, values, fromBill }: { result: Footprint; values: Values; fromBill?: number }) {
  const top = useRef<HTMLElement>(null);
  useEffect(() => top.current?.scrollIntoView({ behavior: "smooth" }), []);

  const [change, setChange] = useState<{ text: string }>();
  const [pending, start] = useTransition();
  const options = WHAT_IFS.filter((w) => w.show(values));

  function attempt(id: string, label: string) {
    start(async () => {
      const x = await tryChange(values, id).catch(() => ({ error: "We couldn't reach the server.", acres: undefined }));
      const a = x.acres;
      if (!a || a.before == null || a.after == null || a.change == null) {
        setChange({ text: x.error ?? "There isn't enough information to compare that." });
      } else if (a.change === 0) {
        setChange({ text: `${label}: no measurable difference.` });
      } else {
        setChange({ text: `${label}: ${a.before} → ${a.after} acres (${Math.abs(a.change)} ${a.change < 0 ? "less" : "more"}).` });
      }
    });
  }

  return (
    <section ref={top} aria-live="polite" className="mt-12 scroll-mt-6 space-y-8">
      <div className="rounded-xl border border-accent bg-card p-6 text-center">
        <p className="text-sm text-muted">{r.atLeast ? "At least" : "About"}</p>
        <p className="font-display text-5xl font-bold text-accent">{r.acres} acres</p>
        <p className="mt-2">of living Indian ecosystem work all year to support you.</p>
        {r.range && <p className="mt-1 text-sm text-muted">Likely range: {r.range.low} to {r.range.high} acres</p>}
        {r.atLeast && <p className="mt-1 text-sm text-muted">Some things weren&apos;t counted, so the real figure could be higher.</p>}
        <p className="mt-4 text-xs text-muted">{r.howToReadIt}</p>
      </div>

      <div className="rounded-xl border border-line p-6 text-center">
        <p>You can&apos;t buy this away, but you can help protect living land.</p>
        <p className="mt-1 text-sm text-muted">A pledge is non-binding and is not an offset of your footprint.</p>
        <Link href="/pledge" className="btn mt-4">Add your pledge</Link>
      </div>

      {options.length > 0 && (
        <div>
          <h3 className="font-semibold">What if you changed one thing?</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((w) => (
              <button key={w.id} type="button" className="btn-ghost cursor-pointer" disabled={pending} onClick={() => attempt(w.id, w.label)}>
                {w.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm">{pending ? "Working it out…" : change?.text}</p>
        </div>
      )}

      <Rows title="By part of life" items={r.partsOfLife} />
      <Rows title="What the acres are for" items={r.services} />

      <details>
        <summary className="cursor-pointer font-semibold">Gases, one by one</summary>
        <ul className="mt-2 space-y-2 text-sm">
          {r.gases.map((g) => (
            <li key={g.key}>
              <div className="flex justify-between gap-4">
                <span>{g.name}</span>
                <span className="whitespace-nowrap font-semibold">{g.value == null ? "Not counted" : `${g.value} kg CO2e · ${g.shareOfTotal}`}</span>
              </div>
              <p className="text-xs text-muted">{g.whatItMeans}</p>
            </li>
          ))}
        </ul>
      </details>

      <div className="space-y-2 text-sm text-muted">
        <h3 className="font-semibold text-foreground">What to keep in mind</h3>
        <p>This is an estimate to show what matters most. It is not for ranking people, and not a certificate or an offset.</p>
        {fromBill && <p>Electricity was estimated at {fromBill} units a month from your bill, using Central Electricity Authority average rates.</p>}
        {r.averageUsed.length > 0 && (
          <p>Indian averages were used, wholly or partly, for: {r.averageUsed.map((k) => PART_NAMES[k] ?? k).join(", ")}.</p>
        )}
        <p>{r.coverage.split(" Questions you skipped")[0]}</p>
        <details>
          <summary className="cursor-pointer">What is not counted</summary>
          <ul className="mt-2 list-disc pl-5">{r.notCounted.map((x) => <li key={x}>{x}</li>)}</ul>
        </details>
        <details>
          <summary className="cursor-pointer">Credits and sources ({r.credits.length})</summary>
          <p className="mt-2">Estimates from the India-first personal footprint API, an independent, non-commercial project.</p>
          <p className="mt-1">PIN code lookup uses the India Post directory. Bill estimates use CEA, Electricity Tariff &amp; Duty, March 2026.</p>
          <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-xs">
            {r.credits.map((c) => (
              <li key={c.name}>
                {c.url ? <a href={c.url} className="underline" target="_blank" rel="noopener noreferrer">{c.name}</a> : c.name}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
