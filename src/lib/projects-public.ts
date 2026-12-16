import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";

const UUID = /^[0-9a-f-]{36}$/i;

/** A published project by id, or null. Used to attach "which project were they looking at" to a pledge. */
export async function findPublishedProject(id: string | null | undefined): Promise<{ id: string; name: string } | null> {
  if (!id || !UUID.test(id)) return null;
  try {
    const [p] = await db()
      .select({ id: projects.id, name: projects.name })
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.published, true)));
    return p ?? null;
  } catch {
    return null;
  }
}
