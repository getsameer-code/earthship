import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A single published project, or null. Drafts are never returned. */
export const getPublishedProject = cache(async (id: string) => {
  if (!UUID.test(id)) return null;
  const [row] = await db()
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.published, true)));
  return row ?? null;
});
