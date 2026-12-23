import type { Metadata } from "next";
import { connection } from "next/server";
import { BrandMark } from "@/components/Brand";
import { getQuestions } from "@/lib/footprint";
import Calculator from "./Calculator";

export const metadata: Metadata = {
  title: "How much living land supports you? — EarthShip",
  description: "A few questions about how you live, and an estimate of the acres of Indian ecosystem that work all year to support you.",
};

export default async function Page() {
  await connection(); // render per request, so a failed fetch is never baked in at build time
  const questions = await getQuestions().catch((e) => {
    console.error("footprint questions failed", e);
    return null;
  });
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <BrandMark />
      <h1 className="font-display font-bold mt-8 text-3xl">How much living land supports you?</h1>
      <p className="mb-8 mt-2 text-muted">
        Answer what you can about how you live. We&apos;ll estimate how many acres of living Indian ecosystem
        work all year to support you. No name or contact details are asked, and we don&apos;t save your answers.
      </p>
      {questions ? (
        <Calculator questions={questions} />
      ) : (
        <p className="rounded-lg border border-line p-4 text-sm text-muted">The calculator is unavailable just now. Please check back soon.</p>
      )}
    </main>
  );
}
