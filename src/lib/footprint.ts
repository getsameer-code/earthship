import "server-only";
import { HIDDEN, INTL, isVisible, type Question, type Values } from "./footprint-form";

// Vinay Bale's India-first personal footprint API. Private key, non-commercial use only.
// Its terms: show the credits and what is not counted, send no names or contact details.
const BASE = process.env.FOOTPRINT_API_URL ?? "https://footprint-private-stage.vinay-bale.workers.dev";

export class FootprintError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit & { next?: { revalidate: number } } = {}): Promise<T> {
  const key = process.env.FOOTPRINT_API_KEY;
  if (!key) throw new FootprintError(0, "FOOTPRINT_API_KEY is not set");
  const res = await fetch(`${BASE}/api/private/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new FootprintError(res.status, `${path}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

export async function getQuestions(): Promise<Question[]> {
  const d = await call<{ questions: Question[] }>("quick-questions", { next: { revalidate: 3600 } });
  return d.questions;
}

const NULL_WHEN_BLANK = new Set(["answers.diet", "answers.flights.domesticOneWayKm", "answers.water.kLPerMonth"]);

/** Rebuilds the request from the question list, so nothing but known, well-formed answers is sent on. */
export function toAnswers(questions: Question[], values: Values) {
  const answers: Record<string, unknown> = {};
  const set = (path: string, value: unknown) => {
    const keys = path.split(".").slice(1);
    const last = keys.pop()!;
    let at = answers;
    for (const k of keys) at = (at[k] ??= {}) as Record<string, unknown>;
    at[last] = value;
  };

  for (const q of questions) {
    if (!isVisible(q.when, values)) continue;
    for (const f of q.fields) {
      if (HIDDEN.has(f.path) || !isVisible(f.when, values)) continue;
      if (f.path === INTL) {
        const count = Number(values[`${INTL}.count`] || NaN);
        const band = values[`${INTL}.distanceBand`];
        if (Number.isInteger(count) && count >= 0 && count <= 200) {
          set(f.path, { count, cabin: "average", ...(["short", "medium", "long"].includes(band) && { distanceBand: band }) });
        }
        continue;
      }
      const raw = typeof values[f.path] === "string" ? values[f.path].trim() : "";
      if (!raw) {
        // null means "don't know", which lets the API use its disclosed default where one exists
        if (q.ifSkipped || NULL_WHEN_BLANK.has(f.path)) set(f.path, null);
        continue;
      }
      if (f.type === "select") {
        if (f.options?.some((o) => o.value === raw)) set(f.path, raw);
      } else if (f.type === "boolean") {
        set(f.path, raw === "true");
      } else {
        const n = Number(raw);
        const ok = Number.isFinite(n) && n >= (f.min ?? 0) && n <= (f.max ?? Infinity) && (f.type !== "integer" || Number.isInteger(n));
        if (ok) set(f.path, n);
      }
    }
  }
  return answers;
}

type Item = { key: string; name: string; value: number | null; state: string; whatItMeans?: string };

type Reply = {
  finalNumber: { acresOfNature: number; range: { low: number; high: number } | null; atLeast: boolean; howToReadIt: string };
  explained: {
    acresOfNature: { services: Item[] };
    emissions: { gases: (Item & { acres: number | null; shareOfTotal: string })[] };
    partsOfLife: (Item & { shareOfTotal?: string })[];
  };
  co2eKg: { averageUsed: string[] };
  coverage: string;
  notCounted: string[];
  credits: string[];
  creditLinks: Record<string, string | null>;
};

export async function footprint(answers: object) {
  const r = await call<Reply>("people-quick", { method: "POST", body: JSON.stringify({ answers, detail: "simple" }) });
  // send the browser only what the page shows
  return {
    acres: r.finalNumber.acresOfNature,
    range: r.finalNumber.range,
    atLeast: r.finalNumber.atLeast,
    howToReadIt: r.finalNumber.howToReadIt,
    services: r.explained.acresOfNature.services,
    gases: r.explained.emissions.gases,
    partsOfLife: r.explained.partsOfLife,
    averageUsed: r.co2eKg.averageUsed,
    coverage: r.coverage,
    notCounted: r.notCounted,
    credits: r.credits.map((name) => ({ name, url: r.creditLinks[name] ?? null })),
  };
}

export type Footprint = Awaited<ReturnType<typeof footprint>>;

export async function whatIf(answers: object, changes: object) {
  const r = await call<{ finalNumber: { acresOfNature: { before: number | null; after: number | null; change: number | null } } }>(
    "people-what-if",
    { method: "POST", body: JSON.stringify({ answers, changes, detail: "simple" }) },
  );
  return r.finalNumber.acresOfNature;
}
