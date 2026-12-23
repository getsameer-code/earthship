import Link from "next/link";
import { BrandMark } from "@/components/Brand";

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-24 text-center">
      <div className="mb-8 flex justify-center"><BrandMark size={56} /></div>
      <h1 className="font-display font-bold text-3xl">Thank you 🌱</h1>
      <p className="mt-4 text-muted">
        Your pledge is in. Nothing has been charged. Someone from the team will write to you
        personally, and you&apos;ll hear as the first reserve takes shape.
      </p>
      {edit && (
        <p className="mt-4 text-sm text-muted">
          Need to change something?{" "}
          <Link href={`/pledge/edit/${encodeURIComponent(edit)}`} className="underline">Edit or withdraw your pledge</Link>
          . Bookmark that link; it&apos;s private to you.
        </p>
      )}
      <p className="mt-4 text-sm text-muted">
        Curious? <Link href="/calculator" className="underline">See how much living land supports you</Link>.
      </p>
      <Link href="/" className="btn-ghost mt-8">Back to home</Link>
    </main>
  );
}
