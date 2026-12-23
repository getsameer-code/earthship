"use server";

import { footprint, FootprintError, getQuestions, toAnswers, whatIf, type Footprint } from "@/lib/footprint";
import { WHAT_IFS, type Values } from "@/lib/footprint-form";

// Nothing is stored: answers go to the footprint API and the reply comes straight back.

function message(e: unknown) {
  console.error("footprint failed", e);
  return e instanceof FootprintError && e.status === 429
    ? "Lots of people are using the calculator right now. Please try again in a minute."
    : "We couldn't work that out just now. Please try again in a moment.";
}

export async function calculate(values: Values): Promise<{ result?: Footprint; error?: string }> {
  try {
    return { result: await footprint(toAnswers(await getQuestions(), values)) };
  } catch (e) {
    return { error: message(e) };
  }
}

export async function tryChange(values: Values, id: string) {
  const w = WHAT_IFS.find((x) => x.id === id);
  if (!w) return { error: "Unknown change" };
  try {
    return { acres: await whatIf(toAnswers(await getQuestions(), values), w.changes) };
  } catch (e) {
    return { error: message(e) };
  }
}
