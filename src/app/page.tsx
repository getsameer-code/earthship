import Image from "next/image";
import Link from "next/link";
import { asc, countDistinct, desc, sum, eq } from "drizzle-orm";
import { db } from "@/db";
import { pledges, projects } from "@/db/schema";
import { inr, inrShort } from "@/lib/config";
import { getTiers } from "@/lib/tiers";

export const revalidate = 300;

async function stats() {
  try {
    const [r] = await db()
      .select({ n: countDistinct(pledges.contactId), total: sum(pledges.amountInr) })
      .from(pledges)
      .where(eq(pledges.withdrawn, false));
    return { n: r.n, total: Number(r.total ?? 0) };
  } catch {
    return null;
  }
}

async function listProjects() {
  try {
    return await db()
      .select()
      .from(projects)
      .where(eq(projects.published, true))
      .orderBy(asc(projects.sortOrder), desc(projects.createdAt));
  } catch {
    return [];
  }
}

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

// Photos are from Wikimedia Commons (cropped and resized). Credits are shown in the footer.
// Tailwind needs these class names written out in full.
function tierWidth(n: number) {
  if (n <= 1) return "sm:max-w-xs";
  if (n === 2) return "sm:w-[calc(50%-0.5rem)]";
  if (n === 3) return "sm:w-[calc(33.333%-0.667rem)]";
  if (n === 4) return "sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]"; // 2x2, then one even row on wide screens
  return "sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]";
}

const PILLARS = [
  {
    title: "Conservation",
    text: "Land set aside and restored, protected for the long term rather than developed.",
    img: "/pillars/conservation.jpg",
    alt: "Dense evergreen rainforest canopy in the southern Western Ghats",
    credits: [{ by: "PJeganathan", license: "CC BY 4.0", licenseUrl: CC_BY, url: commons("Rainforest_tree_in_southern_western_Ghats_IMG_1851.jpg") }],
  },
  {
    title: "Nature trails",
    text: "Walkable, low-impact trails so members can actually be in the places they protect.",
    img: "/pillars/trails.jpg",
    alt: "A group of trekkers walking down a grassy trail on a Western Ghats hillside",
    credits: [{ by: "Kksens85", license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA, url: commons("Trek_at_velliangiri.jpg") }],
  },
  {
    title: "Interpretation centres",
    text: "Small centres where visitors learn about the forest around them: workshops, school visits and local stories.",
    img: "/pillars/centres.jpg",
    alt: "Visitors looking at wildlife murals inside a nature interpretation centre",
    credits: [{ by: "PJeganathan", license: "CC BY-SA 4.0", licenseUrl: CC_BY_SA, url: commons("Visitors_inside_the_Interpretation_Centre_at_Karaivetti_Bird_Sanctuary_JEG3197.jpg") }],
  },
  {
    title: "Campsites",
    text: "A small campsite in each reserve: simple huts and basic tents, close to the land. Quiet, and for members.",
    img: "/pillars/camps.jpg",
    alt: "Aerial view of a campsite at Devarayanadurga: tile-roofed huts among trees, with rocky hills behind",
    credits: [], // our own photos
  },
];

export default async function Home() {
  const [s, reserves, tiers] = await Promise.all([stats(), listProjects(), getTiers()]);
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-16">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem] md:items-start md:gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* @container + cqw: headline size follows this column's width, so each of the three lines always fits */}
        <div className="@container">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">EarthShip</p>
          <h1 className="mt-3 font-display text-[clamp(1.5rem,7.8cqw,3rem)] font-extrabold leading-[1.08] tracking-tight">
            <span className="block">Private nature reserves,</span>
            <span className="block">owned together,</span>
            <span className="block text-accent">held in trust.</span>
          </h1>
          <p className="mt-6 text-lg text-muted">
            Many people contributing a little makes land possible that none of us could protect alone.
            Each reserve will combine conservation, trails, an interpretation centre and a small campsite.
            All land will be held in a charitable trust, not by any individual.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/pledge" className="btn">Add your pledge</Link>
            <Link href="/calculator" className="btn-ghost">How much land supports you?</Link>
          </div>
          {s && s.n > 0 && (
            <dl className="mt-8 flex gap-10">
              <div>
                <dt className="text-sm text-muted">{s.n === 1 ? "Person has pledged" : "People have pledged"}</dt>
                <dd className="font-display text-3xl font-bold">{s.n}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Total pledged</dt>
                <dd className="font-display text-3xl font-bold text-accent">{inr(s.total)}</dd>
              </div>
            </dl>
          )}
        </div>
        {/* top and right-aligned; on phones it comes first, small */}
        <Image
          src="/logo.jpg"
          alt="EarthShip logo: palms and acacia trees by the water"
          width={720}
          height={720}
          priority
          className="logo-tile order-first ml-auto w-32 md:order-none md:ml-0 md:w-full"
        />
      </div>

      <section className="mt-20 grid gap-5 sm:grid-cols-2">
        {PILLARS.map((p) => (
          <div key={p.title} className="overflow-hidden rounded-xl border border-line bg-card">
            <Image src={p.img} alt={p.alt} width={1000} height={750} sizes="(min-width: 640px) 440px, 100vw" className="aspect-[4/3] w-full object-cover" />
            <div className="p-5">
              <h2 className="font-semibold">{p.title}</h2>
              <p className="mt-1 text-sm text-muted">{p.text}</p>
            </div>
          </div>
        ))}
      </section>

      {reserves.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-3xl font-bold">Potential reserves</h2>
          <p className="mt-2 text-muted">Places we&apos;re looking at. Nothing is bought until enough support is in place.</p>
          {/* Each title link is stretched over its whole card (after:inset-0), so a click anywhere opens it. */}
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {reserves.map((r) => (
              <article key={r.id} className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-card hover:border-accent">
                {r.hasImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/projects/${r.id}/image?v=${r.imageVersion}`}
                    alt={r.name}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold">
                    <Link href={`/projects/${r.id}`} scroll={false} className="after:absolute after:inset-0">
                      {r.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {[r.location, r.size].filter(Boolean).join(" · ")}
                  </p>
                  {r.condition && <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm">{r.condition}</p>}
                  {r.fundsNeededInr != null && (
                    <div className="mt-4 flex justify-between gap-4 text-sm">
                      <span className="text-muted">Funds needed</span>
                      <span className="font-semibold">{inrShort(r.fundsNeededInr)}</span>
                    </div>
                  )}
                  <span aria-hidden="true" className="mt-auto pt-4 text-sm font-semibold text-accent">View details →</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tiers.length > 0 && (
      <section className="mt-20">
        <h2 className="font-display text-3xl font-bold">Membership</h2>
        <p className="mt-2 text-muted">Indicative tiers. Final terms will be set once the trust is formed.</p>
        {/* Balanced rows for any number of tiers: 1-3 in one row, 4 as a 2x2, 5+ in rows of 3 with leftovers centred. */}
        <div className={`mt-6 flex flex-wrap justify-center gap-4 ${tiers.length === 4 ? "lg:-mx-16" : ""}`}>
          {tiers.map((t) => (
            <Link
              key={t.id}
              href={`/pledge?tier=${t.id}`}
              className={`flex w-full flex-col rounded-xl border border-line bg-card p-6 text-center hover:border-accent ${tierWidth(tiers.length)}`}
            >
              <div className="font-semibold">{t.name}</div>
              <div className="mt-2 text-2xl font-semibold text-accent">
                {t.custom && <span className="mr-1 text-sm font-normal text-muted">from</span>}
                {inr(t.amountInr)}
              </div>
              <p className="mt-3 text-sm text-muted">{t.blurb}</p>
              <span className="mt-auto pt-5 text-sm font-semibold text-accent">Pledge →</span>
            </Link>
          ))}
        </div>
      </section>
      )}

      <section className="mt-20 rounded-xl border border-line p-6 text-sm text-muted">
        <h2 className="mb-2 font-semibold text-foreground">How this works right now</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>You pledge. It&apos;s a non-binding statement of intent and no money is collected.</li>
          <li>We form the trust and identify the first reserve.</li>
          <li>Pledgers are invited, with full details and legal terms, to convert to membership.</li>
        </ol>
      </section>

      <footer className="mt-16 space-y-3 text-xs text-muted">
        <p>
          Some photos from Wikimedia Commons, cropped and resized:{" "}
          {PILLARS.filter((p) => p.credits.length > 0).map((p, i) => (
            <span key={p.title}>
              {i > 0 && " · "}
              {p.title}:{" "}
              {p.credits.map((c, j) => (
                <span key={c.url}>
                  {j > 0 && ", "}
                  <a href={c.url} className="underline" target="_blank" rel="noopener noreferrer">{c.by}</a>{" "}
                  (<a href={c.licenseUrl} className="underline" target="_blank" rel="noopener noreferrer">{c.license}</a>)
                </span>
              ))}
            </span>
          ))}
          .
        </p>
        <div className="flex justify-between">
          <span>© EarthShip</span>
          <Link href="/admin">Team</Link>
        </div>
      </footer>
    </main>
  );
}
