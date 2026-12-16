import Link from "next/link";
import type { Project } from "@/db/schema";
import { inrShort, SITE_URL } from "@/lib/config";
import ShareButtons from "./ShareButtons";

/** The full project card, used both in the popup and on the project's own page. */
export default function ProjectDetail({ project: p, titleId }: { project: Project; titleId: string }) {
  const url = `${SITE_URL}/projects/${p.id}`;
  const message = `${p.name}${p.location ? `, ${p.location}` : ""}: a potential EarthShip nature reserve`;
  return (
    <>
      {p.hasImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/projects/${p.id}/image?v=${p.imageVersion}`} alt={p.name} className="aspect-[4/3] w-full object-cover" />
      )}
      <div className="p-5 sm:p-6">
        <h1 id={titleId} className="font-display text-2xl font-bold">{p.name}</h1>
        <p className="mt-1 text-sm text-muted">{[p.location, p.size].filter(Boolean).join(" · ")}</p>
        {p.condition && <p className="mt-4 whitespace-pre-line text-sm">{p.condition}</p>}
        <dl className="mt-4 space-y-1 text-sm">
          {p.fundsNeededInr != null && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Funds needed</dt>
              <dd className="font-semibold">{inrShort(p.fundsNeededInr)}</dd>
            </div>
          )}
          {p.showPoc && p.poc && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Contact</dt>
              <dd className="text-right">{p.poc}</dd>
            </div>
          )}
        </dl>
        <Link href={`/pledge?project=${p.id}`} className="btn mt-5">Pledge your support</Link>
        <div className="mt-5 border-t border-line pt-4">
          <ShareButtons url={url} message={message} />
        </div>
      </div>
    </>
  );
}
