"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

/** Popup for an intercepted route. Closing it goes back to the page underneath. */
export default function Modal({ children, labelledBy }: { children: React.ReactNode; labelledBy: string }) {
  // A parallel slot stays filled when you follow a link elsewhere (e.g. to /pledge), so hide it there.
  const pathname = usePathname();
  if (!pathname.startsWith("/projects/")) return null;
  return <Dialog labelledBy={labelledBy}>{children}</Dialog>;
}

function Dialog({ children, labelledBy }: { children: React.ReactNode; labelledBy: string }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal(); // traps focus and handles Esc
    return () => d?.close();
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // The close event arrives late; ignore it if the dialog has been reopened since.
      onClose={() => { if (!ref.current?.open) router.back(); }}
      // A click whose target is the dialog itself landed on the backdrop.
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-line bg-card text-foreground backdrop:bg-black/60"
    >
      {/* zero-height sticky bar keeps the close button in view while a long card scrolls */}
      <div className="sticky top-0 z-10 h-0">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-xl leading-none"
        >
          ×
        </button>
      </div>
      {/* keeps the title clear of the close button when there's no photo */}
      <div className="[&>div:first-child>h1]:pr-12">{children}</div>
    </dialog>
  );
}
