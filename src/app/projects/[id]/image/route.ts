import { eq } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/db";
import { projectImages, projects } from "@/db/schema";
import { isAdmin } from "@/lib/auth";

const UUID = /^[0-9a-f-]{36}$/i;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db()
    .select({ published: projects.published, type: projectImages.contentType, data: projectImages.dataBase64 })
    .from(projectImages)
    .innerJoin(projects, eq(projects.id, projectImages.projectId))
    .where(eq(projectImages.projectId, id));
  // Drafts' photos are only visible to admins.
  if (!row || (!row.published && !(await isAdmin()))) return new Response("Not found", { status: 404 });
  let body = Buffer.from(row.data, "base64");
  let type = row.type;
  // ?og=1: a small 1200x630 crop for link previews (WhatsApp skips large images).
  if (new URL(req.url).searchParams.has("og")) {
    body = await sharp(body).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 70, mozjpeg: true }).toBuffer();
    type = "image/jpeg";
  }
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": type,
      // URL carries ?v=<imageVersion>, so a changed photo is a new URL
      "cache-control": row.published ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
