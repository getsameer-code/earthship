"use client";

import { useState } from "react";

export default function ShareButtons({ url, message }: { url: string; message: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
      setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost font-semibold hover:border-accent"
        >
          Share on WhatsApp
        </a>
        <button type="button" onClick={copy} className="btn-ghost cursor-pointer hover:border-accent">
          <span aria-live="polite">{status === "copied" ? "Link copied" : "Copy link"}</span>
        </button>
      </div>
      {/* Shown only if the browser blocks clipboard access, so the link can be copied by hand. */}
      {status === "failed" && <p role="alert" className="mt-2 break-all text-sm text-muted">Copy this link: {url}</p>}
    </div>
  );
}
