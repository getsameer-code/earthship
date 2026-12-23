"use client";

import { useState, useTransition } from "react";
import { unitsFromBill } from "@/lib/electricity";
import { fieldLabel, HIDDEN, INTL, isVisible, optionLabel, type Field, type Question, type Values } from "@/lib/footprint-form";
import type { Footprint } from "@/lib/footprint";
import { calculate } from "./actions";
import Result from "./Result";

const SECTIONS = [
  { title: "Where you live", ids: ["location", "people"] },
  { title: "Food", ids: ["diet"] },
  { title: "Power, cooking and water", ids: ["electricity", "cooking", "water"] },
  { title: "Getting around", ids: ["commute", "flights"] },
];

const KWH = "answers.electricity.kWhPerMonth";
const KL = "answers.water.kLPerMonth";
// Government supply norm, litres a person a day. The API assumes the same when water is left blank.
const LITRES = { urban: 135, rural: 55 } as Record<string, number>;

type Set_ = (path: string, x: string) => void;
type Bill = { rupees: string; months: number };

export default function Calculator({ questions }: { questions: Question[] }) {
  const [values, setValues] = useState<Values>({});
  const [bill, setBill] = useState<Bill>({ rupees: "", months: 1 });
  // the answers behind the result on screen, so "what if" stays in step with it
  const [shown, setShown] = useState<{ result: Footprint; values: Values; fromBill?: number; n: number } | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const set: Set_ = (path, x) => setValues((v) => ({ ...v, [path]: x }));
  const visible = questions.filter((q) => isVisible(q.when, values) && q.fields.some((f) => !HIDDEN.has(f.path)));

  const state = values["answers.state"] ?? "";
  const context = values["answers.context"] ?? "";
  const people = Number(values["answers.people"] || 0);
  const water = people > 0 && LITRES[context] ? Math.round(((people * LITRES[context] * 365) / 12 / 1000) * 10) / 10 : undefined;
  const fromBill = values[KWH] ? undefined : unitsFromBill(Number(bill.rupees) / bill.months, state, context === "rural");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    const sent = fromBill ? { ...values, [KWH]: String(fromBill) } : values;
    start(async () => {
      const r = await calculate(sent).catch(() => ({ error: "We couldn't reach the server. Please try again.", result: undefined }));
      if (r.result) setShown({ result: r.result, values: sent, fromBill, n: (shown?.n ?? 0) + 1 });
      else setError(r.error);
    });
  }

  const block = (q: Question) => {
    const fields = q.fields.filter((f) => !HIDDEN.has(f.path) && isVisible(f.when, values));
    return (
      <fieldset key={q.id} className="space-y-3">
        <legend className="mb-3 font-semibold">{q.prompt}</legend>
        {q.id === "location" && <Pin set={set} />}
        {q.id === "electricity" ? (
          <Electricity fields={fields} values={values} set={set} bill={bill} setBill={setBill} fromBill={fromBill} state={state} />
        ) : (
          <div className="grid items-end gap-4 sm:grid-cols-2">
            {fields.map((f) =>
              f.path === KL ? (
                <Water key={f.path} f={f} values={values} set={set} estimate={water} people={people} litres={LITRES[context]} />
              ) : (
                <Input key={f.path} f={f} values={values} set={set} />
              ),
            )}
          </div>
        )}
        {q.ifSkipped && <p className="text-xs text-muted">If skipped: {q.ifSkipped}</p>}
      </fieldset>
    );
  };

  const core = visible.filter((q) => !q.optional);
  const placed = new Set(SECTIONS.flatMap((s) => s.ids));
  const sections = [...SECTIONS, { title: "A little more", ids: core.filter((q) => !placed.has(q.id)).map((q) => q.id) }]
    .map((s) => ({ ...s, questions: core.filter((q) => s.ids.includes(q.id)) }))
    .filter((s) => s.questions.length);

  return (
    <>
      <form onSubmit={submit} className="space-y-5">
        {sections.map((s, i) => (
          <section key={s.title} className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <h2 className="mb-5 flex items-center gap-3 font-display text-xl font-bold">
              <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-full bg-accent font-sans text-sm text-accent-fg">{i + 1}</span>
              {s.title}
            </h2>
            <div className="space-y-7">{s.questions.map(block)}</div>
          </section>
        ))}
        <details className="group rounded-2xl border border-dashed border-line p-5 sm:p-6">
          <summary className="cursor-pointer font-display text-xl font-bold">
            Want a closer estimate?
            <span className="mt-1 block font-sans text-sm font-normal text-muted">A few more optional questions about food, home, spending and waste.</span>
          </summary>
          <div className="mt-6 space-y-7">{visible.filter((q) => q.optional).map(block)}</div>
        </details>
        {error && <p role="alert" className="rounded-lg border border-red-400 p-3 text-sm text-red-600">{error}</p>}
        <button className="btn w-full py-3 text-base" disabled={pending}>
          {pending ? "Working it out…" : shown ? "Recalculate" : "Show my estimate"}
        </button>
      </form>
      {shown && <Result key={shown.n} result={shown.result} values={shown.values} fromBill={shown.fromBill} />}
    </>
  );
}

/** Fills in state and city/village. The PIN is looked up in the browser and never sent with the answers. */
function Pin({ set }: { set: Set_ }) {
  const [pin, setPin] = useState("");
  const [note, setNote] = useState("");

  async function change(x: string) {
    const p = x.replace(/\D/g, "").slice(0, 6);
    setPin(p);
    setNote("");
    if (p.length !== 6) return;
    try {
      const table: Record<string, string> = await (await fetch(`/pins/${p[0]}.json`)).json();
      const hit = table[p];
      if (!hit) return setNote("We don't know that PIN code. Please choose below.");
      const village = hit.endsWith("v");
      set("answers.state", hit.slice(0, 2));
      set("answers.context", village ? "rural" : "urban");
      setNote(`Filled in below. It looks like a ${village ? "village" : "city or town"}; change it if that's wrong.`);
    } catch {
      setNote("Couldn't look that up. Please choose below.");
    }
  }

  return (
    <label className="block">
      <span className="label">PIN code (fills the two boxes below)</span>
      <input className="input max-w-40 tracking-widest" inputMode="numeric" autoComplete="postal-code" placeholder="560001"
        value={pin} onChange={(e) => change(e.target.value)} />
      <span aria-live="polite" className="mt-1 block text-xs text-muted">{note}</span>
    </label>
  );
}

function Electricity({ fields, values, set, bill, setBill, fromBill, state }: {
  fields: Field[]; values: Values; set: Set_; bill: Bill; setBill: (b: Bill) => void; fromBill?: number; state: string;
}) {
  return (
    <div className="space-y-3">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {fields.filter((f) => f.path === KWH).map((f) => <Input key={f.path} f={f} values={values} set={set} />)}
        <div>
          <label className="label" htmlFor="bill">Or your bill amount (₹)</label>
          <input id="bill" type="number" inputMode="numeric" min={0} className="input disabled:opacity-50" disabled={!!values[KWH]}
            value={bill.rupees} onChange={(e) => setBill({ ...bill, rupees: e.target.value })} />
          <div className="mt-2">
            <Chips name="Bill covers" value={String(bill.months)} onChange={(x) => setBill({ ...bill, months: Number(x || 1) })}
              options={[{ value: "1", label: "for 1 month" }, { value: "2", label: "for 2 months" }]} />
          </div>
        </div>
      </div>
      {!values[KWH] && bill.rupees && (
        <p aria-live="polite" className="rounded-lg border border-line bg-background p-3 text-sm">
          {fromBill ? (
            <>
              About <strong>{fromBill} units a month</strong>, using average rates for your state.
              <span className="block text-xs text-muted">If you get free or subsidised units, this will be too low. The units printed on your bill are better.</span>
            </>
          ) : state ? "That amount is too small to estimate from. Please enter the units." : "Choose your state above and we'll estimate the units."}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.filter((f) => f.path !== KWH).map((f) => <Input key={f.path} f={f} values={values} set={set} />)}
      </div>
    </div>
  );
}

function Water({ f, values, set, estimate, people, litres }: {
  f: Field; values: Values; set: Set_; estimate?: number; people: number; litres?: number;
}) {
  // shown in the box until typed over; left unsent, so the result says it is an assumption
  const [editing, setEditing] = useState(false);
  const typed = values[f.path] ?? "";
  const guessing = !typed && !editing && estimate !== undefined;
  return (
    <label className="block sm:col-span-2">
      <span className="label">{fieldLabel(f)}</span>
      <input type="number" inputMode="decimal" min={f.min} max={f.max} step="any"
        className={`input max-w-40 ${guessing ? "italic text-muted" : ""}`}
        value={guessing ? estimate : typed}
        onFocus={(e) => { setEditing(true); e.target.select(); }} onBlur={() => setEditing(false)}
        onChange={(e) => set(f.path, e.target.value)} />
      <span className="mt-1 block text-xs text-muted">
        {typed ? "Using your figure." : estimate !== undefined
          ? `Our guess: ${people} ${people === 1 ? "person" : "people"} × ${litres} litres a day. Change it if you know better.`
          : "Tell us your city or village and household size above, and we'll guess."}
      </span>
    </label>
  );
}

/** Tap to choose, tap again to clear. */
function Chips({ name, value, options, onChange }: {
  name: string; value: string; options: { value: string; label: string }[]; onChange: (x: string) => void;
}) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(value === o.value ? "" : o.value)}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${value === o.value ? "border-accent bg-accent font-semibold text-accent-fg" : "border-line hover:border-accent"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Input({ f, values, set }: { f: Field; values: Values; set: Set_ }) {
  const chips = (path: string, label: string, options: { value: string; label: string }[]) => (
    <div key={path} className="sm:col-span-2">
      <span className="label">{label}</span>
      <Chips name={label} value={values[path] ?? ""} options={options} onChange={(x) => set(path, x)} />
    </div>
  );
  const number = (path: string, label: string, min = 0, max?: number, whole = false) => (
    <label key={path} className="block">
      <span className="label">{label}</span>
      <input type="number" inputMode={whole ? "numeric" : "decimal"} className="input" min={min} max={max} step={whole ? 1 : "any"}
        value={values[path] ?? ""} onChange={(e) => set(path, e.target.value)} />
    </label>
  );

  if (f.path === INTL) {
    return (
      <>
        {number(`${INTL}.count`, "Return flights abroad", 0, 200, true)}
        {Number(values[`${INTL}.count`]) > 0 &&
          chips(`${INTL}.distanceBand`, "How far, typically?", [
            { value: "short", label: "Nearby countries" },
            { value: "medium", label: "Gulf or South-East Asia" },
            { value: "long", label: "Europe, America or similar" },
          ])}
      </>
    );
  }
  if (f.type === "boolean") return chips(f.path, fieldLabel(f), [{ value: "true", label: "Yes" }, { value: "false", label: "No" }]);
  if (f.type === "select") {
    const options = f.options!.map((o) => ({ value: o.value, label: optionLabel(f, o) }));
    if (f.path !== "answers.state") return chips(f.path, fieldLabel(f), options);
    return (
      <label className="block">
        <span className="label">{fieldLabel(f)}</span>
        <select className="input" value={values[f.path] ?? ""} onChange={(e) => set(f.path, e.target.value)}>
          <option value="">Choose…</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }
  return number(f.path, fieldLabel(f), f.min, f.max, f.type === "integer");
}
