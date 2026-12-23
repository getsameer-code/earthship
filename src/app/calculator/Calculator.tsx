"use client";

import { useState, useTransition } from "react";
import { fieldLabel, HIDDEN, INTL, isVisible, optionLabel, type Field, type Question, type Values } from "@/lib/footprint-form";
import type { Footprint } from "@/lib/footprint";
import { calculate } from "./actions";
import Result from "./Result";

export default function Calculator({ questions }: { questions: Question[] }) {
  const [values, setValues] = useState<Values>({});
  // the answers behind the result on screen, so "what if" stays in step with it
  const [shown, setShown] = useState<{ result: Footprint; values: Values; n: number } | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const set = (path: string, x: string) => setValues((v) => ({ ...v, [path]: x }));
  const visible = questions.filter((q) => isVisible(q.when, values) && q.fields.some((f) => !HIDDEN.has(f.path)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const r = await calculate(values).catch(() => ({ error: "We couldn't reach the server. Please try again.", result: undefined }));
      if (r.result) setShown({ result: r.result, values, n: (shown?.n ?? 0) + 1 });
      else setError(r.error);
    });
  }

  const block = (q: Question) => (
    <fieldset key={q.id} className="space-y-2">
      <legend className="mb-2 font-semibold">{q.prompt}</legend>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        {q.fields
          .filter((f) => !HIDDEN.has(f.path) && isVisible(f.when, values))
          .map((f) => <Input key={f.path} f={f} values={values} set={set} />)}
      </div>
      {q.ifSkipped && <p className="text-xs text-muted">If skipped: {q.ifSkipped}</p>}
    </fieldset>
  );

  return (
    <>
      <form onSubmit={submit} className="space-y-8">
        {visible.filter((q) => !q.optional).map(block)}
        <details className="rounded-xl border border-line p-4">
          <summary className="cursor-pointer font-semibold">More detail, for a closer estimate (optional)</summary>
          <div className="mt-6 space-y-8">{visible.filter((q) => q.optional).map(block)}</div>
        </details>
        {error && <p role="alert" className="rounded-lg border border-red-400 p-3 text-sm text-red-600">{error}</p>}
        <button className="btn" disabled={pending}>
          {pending ? "Working it out…" : shown ? "Recalculate" : "Show my estimate"}
        </button>
      </form>
      {shown && <Result key={shown.n} result={shown.result} values={shown.values} />}
    </>
  );
}

function Input({ f, values, set }: { f: Field; values: Values; set: (path: string, x: string) => void }) {
  const select = (path: string, label: string, options: { value: string; label: string }[]) => (
    <label key={path} className="block">
      <span className="label">{label}</span>
      <select className="input" value={values[path] ?? ""} onChange={(e) => set(path, e.target.value)}>
        <option value="">Skip</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
  const number = (path: string, label: string, min = 0, max?: number, whole = false) => (
    <label key={path} className="block">
      <span className="label">{label}</span>
      <input type="number" inputMode="decimal" className="input" min={min} max={max} step={whole ? 1 : "any"}
        value={values[path] ?? ""} onChange={(e) => set(path, e.target.value)} />
    </label>
  );

  if (f.path === INTL) {
    return (
      <>
        {number(`${INTL}.count`, "Return flights abroad", 0, 200, true)}
        {Number(values[`${INTL}.count`]) > 0 &&
          select(`${INTL}.distanceBand`, "How far, typically?", [
            { value: "short", label: "Short (nearby countries)" },
            { value: "medium", label: "Medium (e.g. Gulf, South-East Asia)" },
            { value: "long", label: "Long (e.g. Europe, America)" },
          ])}
      </>
    );
  }
  if (f.type === "select") return select(f.path, fieldLabel(f), f.options!.map((o) => ({ value: o.value, label: optionLabel(f, o) })));
  if (f.type === "boolean") return select(f.path, fieldLabel(f), [{ value: "true", label: "Yes" }, { value: "false", label: "No" }]);
  return number(f.path, fieldLabel(f), f.min, f.max, f.type === "integer");
}
