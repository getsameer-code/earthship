"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { pledges } from "@/db/schema";
import { pledgeIdFromToken } from "@/lib/auth";
import { readPledgeChange } from "@/lib/pledge-edit";
import { getTiers } from "@/lib/tiers";

export type EditState = { error?: string; saved?: boolean };

async function load(token: string) {
  const id = pledgeIdFromToken(token);
  if (!id) return null;
  const [p] = await db().select().from(pledges).where(eq(pledges.id, id));
  return p ?? null;
}

export async function updateMyPledge(token: string, _prev: EditState, fd: FormData): Promise<EditState> {
  const cur = await load(token);
  if (!cur) return { error: "This link isn't valid." };
  const tiers = (await getTiers()).concat((await getTiers({ all: true })).filter((t) => t.id === cur.tier));
  const change = readPledgeChange(fd, tiers, { admin: false, current: cur });
  if ("error" in change) return { error: change.error };
  await db()
    .update(pledges)
    .set({ tier: change.tier.id, tierName: change.tier.name, amountInr: change.amountInr, message: change.message })
    .where(eq(pledges.id, cur.id));
  revalidatePath("/");
  revalidatePath(`/admin/contacts/${cur.contactId}`);
  return { saved: true };
}

export async function setMyWithdrawn(token: string, withdrawn: boolean) {
  const cur = await load(token);
  if (!cur) return;
  await db().update(pledges).set({ withdrawn }).where(eq(pledges.id, cur.id));
  revalidatePath("/");
  revalidatePath(`/admin/contacts/${cur.contactId}`);
  revalidatePath(`/pledge/edit/${token}`);
}
