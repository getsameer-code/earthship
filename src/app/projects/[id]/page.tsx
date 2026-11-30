import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandMark } from "@/components/Brand";
import ProjectDetail from "@/components/ProjectDetail";
import { inrShort } from "@/lib/config";
import { getPublishedProject } from "@/lib/project";

// This is what a shared link opens. The metadata drives the WhatsApp preview.
export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  const p = await getPublishedProject((await params).id);
  if (!p) return {};
  const title = `${p.name} — EarthShip`;
  const description =
    [p.location, p.size, p.fundsNeededInr != null ? `Funds needed ${inrShort(p.fundsNeededInr)}` : null]
      .filter(Boolean)
      .join(" · ") || "A potential EarthShip nature reserve.";
  const image = p.hasImage
    ? { url: `/projects/${p.id}/image?v=${p.imageVersion}&og=1`, width: 1200, height: 630, alt: p.name }
    : { url: "/opengraph-image.png" };
  return {
    title,
    description,
    alternates: { canonical: `/projects/${p.id}` },
    openGraph: { title, description, url: `/projects/${p.id}`, siteName: "EarthShip", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function Page({ params }: PageProps<"/projects/[id]">) {
  const project = await getPublishedProject((await params).id);
  if (!project) notFound();
  return (
    <main className="mx-auto w-full max-w-lg px-5 py-12">
      <BrandMark />
      <article className="mt-8 overflow-hidden rounded-xl border border-line bg-card">
        <ProjectDetail project={project} titleId="project-title" />
      </article>
      <Link href="/" className="mt-6 inline-block text-sm text-muted underline">See all of EarthShip</Link>
    </main>
  );
}
