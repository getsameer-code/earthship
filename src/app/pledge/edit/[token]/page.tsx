import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { BrandMark } from "@/components/Brand";
import { db } from "@/db";
import { pledges } from "@/db/schema";
import { pledgeIdFromToken } from "@/lib/auth";
import { getTiers } from "@/lib/tiers";
import EditForm from "./EditForm";
import { setMyWithdrawn } from "./actions";

export const metadata: Metadata = { title: "Change your pledge — EarthShip", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const id = pledgeIdFromToken(decodeURIComponent(token));
  const [p] = id ? await db().select().from(pledges).where(eq(pledges.id, id)) : [];
  if (!p) {
    return (
      <main className="mx-auto w-full max-w-xl px-5 py-24 text-center">
        <BrandMark />
        <h1 className="font-display font-bold mt-8 text-2xl">This link isn&apos;t valid</h1>
        <p className="mt-3 text-muted">Please use the link from your confirmation, or write to us and we&apos;ll sort it out.</p>
      </main>
    );
  }
  const t = decodeURIComponent(token);
  const live = await getTiers();
  const tiers = live.some((x) => x.id === p.tier) ? live : live.concat((await getTiers({ all: true })).filter((x) => x.id === p.tier));
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <BrandMark />
      <h1 className="font-display font-bold mt-8 text-3xl">Change your pledge</h1>
      <p className="mb-8 mt-2 text-muted">Keep this link private: anyone with it can change your pledge. Nothing has been charged.</p>
      {p.withdrawn ? (
        <form action={setMyWithdrawn.bind(null, t, false)}>
          <p className="mb-4 rounded-lg border border-line p-4 text-sm">Your pledge is currently withdrawn.</p>
          <button className="btn">Reinstate my pledge</button>
        </form>
      ) : (
        <>
          <EditForm token={t} tiers={tiers} tier={p.tier} amount={p.amountInr} message={p.message ?? ""} />
          <form action={setMyWithdrawn.bind(null, t, true)} className="mt-10 border-t border-line pt-6">
            <button className="text-sm text-muted underline">Withdraw my pledge</button>
          </form>
        </>
      )}
    </main>
  );
}
