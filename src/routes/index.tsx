import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  randomBuilderTitle,
  renderIdCard,
  renderProfileFrame,
} from "@/lib/frame-render";
import { cloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HH Goa 2026 Frame Generator | #FrameInGoa" },
      {
        name: "description",
        content:
          "Make your Hacker House Goa 2026 profile frame or Builder ID card in seconds. Upload a photo, preview instantly, download and share with #FrameInGoa.",
      },
      { property: "og:title", content: "HH Goa 2026 Frame Generator" },
      { property: "og:image", content: "/og-default.png" },
      {
        property: "og:description",
        content:
          "Upload a photo, get an HH Goa 2026 profile frame or Builder ID card. Renders entirely in your browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = "frame" | "card";

function Index() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [tab, setTab] = useState<Tab>("frame");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [title, setTitle] = useState(randomBuilderTitle());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sharing, setSharing] = useState<null | "x" | "linkedin" | "instagram">(
    null,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFile = useCallback((file: File | undefined) => {
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const el = new Image();
      el.onload = () => setImg(el);
      el.onerror = () =>
        setError(
          "That image couldn't be read here (HEIC often needs converting to JPG/PNG first).",
        );
      el.src = String(reader.result);
    };
    reader.onerror = () => setError("Couldn't read that file. Try another photo.");
    reader.readAsDataURL(file);
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      if (tab === "frame") renderProfileFrame(c, img);
      else renderIdCard(c, img, { name, role, title });
      setPreview(c.toDataURL("image/png"));
    };
    if (document.fonts?.ready) {
      Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 1200)),
      ]).then(draw);
    }
    draw();
    return () => {
      cancelled = true;
    };
  }, [img, tab, name, role, title]);

  const download = (type: "image/png" | "image/jpeg") => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL(type, 0.92);
    a.download = `hh-goa-2026-${tab}.${type === "image/png" ? "png" : "jpg"}`;
    a.click();
  };

  const canvasToBlob = (c: HTMLCanvasElement): Promise<Blob | null> =>
    new Promise((res) => c.toBlob((b) => res(b), "image/png"));

  const caption =
    tab === "card"
      ? `Locked in for Hacker House Goa 2026 ${title ? `as a ${title}` : ""} 🌴 #FrameInGoa`
      : "Framed and ready for Hacker House Goa 2026 🌴🔥 #FrameInGoa";

  // Uploads the current canvas once and returns the blob + a shareable
  // page URL (with OG tags) that all three platforms can point at.
  const prepareShare = async (): Promise<{
    blob: Blob | null;
    shareLink: string | null;
  }> => {
    const c = canvasRef.current;
    if (!c) return { blob: null, shareLink: null };
    const blob = await canvasToBlob(c);
    if (!blob) return { blob: null, shareLink: null };

    if (!cloudinaryConfigured) {
      return { blob, shareLink: null };
    }
    try {
      const url = await uploadToCloudinary(blob);
      const shareLink = `${window.location.origin}/share?img=${encodeURIComponent(
        url,
      )}&name=${encodeURIComponent(name)}&mode=${tab}`;
      return { blob, shareLink };
    } catch {
      setError("Couldn't upload the image for preview — some share options may fall back to download.");
      return { blob, shareLink: null };
    }
  };

  const fallbackDownload = (blob: Blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hh-goa-2026.png";
    a.click();
  };

  const shareToX = async () => {
    setSharing("x");
    setNotice(null);
    try {
      const { blob, shareLink } = await prepareShare();
      if (!blob) return;

      const text = shareLink ? `${caption} ${shareLink}` : caption;
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener",
      );
      if (!shareLink) fallbackDownload(blob);
    } finally {
      setSharing(null);
    }
  };

  const shareToLinkedIn = async () => {
    setSharing("linkedin");
    setNotice(null);
    try {
      const { blob, shareLink } = await prepareShare();
      if (!blob) return;

      if (shareLink) {
        // LinkedIn's share-offsite endpoint only accepts a URL — it pulls
        // title/description/image from that page's OG meta tags, it does
        // NOT accept prefilled caption text as a param anymore.
        window.open(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
            shareLink,
          )}`,
          "_blank",
          "noopener",
        );
      } else {
        // No hosted link available — nothing for LinkedIn to preview.
        // Best we can do is get the image and caption into the user's hands.
        fallbackDownload(blob);
        await navigator.clipboard?.writeText(caption).catch(() => {});
        setNotice(
          "Couldn't generate a preview link, so we downloaded the image and copied your caption instead — attach it manually on LinkedIn.",
        );
      }
    } finally {
      setSharing(null);
    }
  };

  const shareToInstagram = async () => {
    setSharing("instagram");
    setNotice(null);
    try {
      const { blob } = await prepareShare();
      if (!blob) return;

      // Instagram has no web share-intent URL. On mobile with Web Share
      // API + file support, hand off to the native share sheet so the
      // user can pick Instagram directly.
      const file = new File([blob], "hh-goa-2026.png", { type: "image/png" });
      const canNativeShare =
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canNativeShare) {
        try {
          await navigator.share({ files: [file], text: caption });
          return;
        } catch {
          // user cancelled or share failed — fall through to fallback
        }
      }

      // Desktop / unsupported browsers: Instagram can't be opened directly,
      // so give the user the asset + caption to post manually.
      fallbackDownload(blob);
      await navigator.clipboard?.writeText(caption).catch(() => {});
      setNotice(
        "Instagram doesn't support direct web sharing — we downloaded your image and copied the caption. Open Instagram and post it from there.",
      );
    } finally {
      setSharing(null);
    }
  };

  return (
    <div className="min-h-screen bg-sunset text-white">
      <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-16 sm:px-6">
        <header className="text-center">
          <span className="inline-block rounded-full bg-lime px-4 py-1 text-xs font-bold tracking-widest text-ink">
            #FrameInGoa
          </span>
          <h1 className="font-display mt-4 text-4xl leading-[0.95] tracking-tight sm:text-6xl">
            HACKER HOUSE
            <br />
            GOA 2026
          </h1>
          <p className="mt-3 text-sm text-white/80 sm:text-base">
            Frame generator — upload once, get your profile frame or Builder ID card.
          </p>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="glass-card p-5 sm:p-6">
            <label
              htmlFor="photo"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/40 bg-white/5 px-4 py-10 text-center transition hover:border-lime hover:bg-white/10"
            >
              <span className="font-display text-lg">Upload your photo</span>
              <span className="mt-1 text-xs text-white/70">JPG, PNG or HEIC</span>
              <input
                id="photo"
                type="file"
                accept="image/*,.heic,.heif"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>
            {error && (
              <p className="mt-3 rounded-xl bg-black/30 px-3 py-2 text-xs text-lime">
                {error}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-2 rounded-full bg-black/25 p-1">
              {(
                [
                  ["frame", "Profile Frame"],
                  ["card", "Builder ID Card"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
                    tab === key ? "bg-lime text-ink" : "text-white/80 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "card" && (
              <div className="mt-5 space-y-3">
                <Field
                  label="Name"
                  value={name}
                  onChange={setName}
                  placeholder="Ada Fernandes"
                />
                <Field
                  label="Stack / Role"
                  value={role}
                  onChange={setRole}
                  placeholder="Full-stack • TypeScript + Rust"
                />
                <div>
                  <span className="text-xs font-semibold tracking-wide text-white/70">
                    Builder title
                  </span>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Deploy Goblin"
                      className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-sm outline-none placeholder:text-white/40 focus:border-lime"
                    />
                    <button
                      onClick={() => setTitle(randomBuilderTitle())}
                      className="shrink-0 rounded-xl bg-lime px-3 py-2 text-sm font-bold text-ink transition hover:brightness-110"
                    >
                      Surprise Me
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="glass-card p-5 sm:p-6">
            <h2 className="font-display text-lg">Preview</h2>
            <div className="mt-4 overflow-hidden rounded-2xl bg-black/25">
              {preview ? (
                <img
                  src={preview}
                  alt={
                    tab === "frame"
                      ? "Preview of your Hacker House Goa 2026 profile frame"
                      : "Preview of your Hacker House Goa 2026 Builder ID card"
                  }
                  className="block w-full"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center px-6 text-center text-sm text-white/60">
                  Your framed image shows up here the moment you upload a photo.
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />

            {notice && (
              <p className="mt-3 rounded-xl bg-black/30 px-3 py-2 text-xs text-lime">
                {notice}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                disabled={!img}
                onClick={() => download("image/png")}
                className="flex-1 rounded-xl bg-lime px-4 py-3 text-sm font-bold text-ink transition hover:brightness-110 disabled:opacity-40"
              >
                Download PNG
              </button>
              <button
                disabled={!img}
                onClick={() => download("image/jpeg")}
                className="flex-1 rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/20 disabled:opacity-40"
              >
                Download JPEG
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                disabled={!img || sharing !== null}
                onClick={shareToX}
                className="rounded-xl bg-ink px-3 py-3 text-sm font-bold text-lime transition hover:brightness-125 disabled:opacity-40"
              >
                {sharing === "x" ? "…" : "Share to X"}
              </button>
              <button
                disabled={!img || sharing !== null}
                onClick={shareToLinkedIn}
                className="rounded-xl bg-ink px-3 py-3 text-sm font-bold text-lime transition hover:brightness-125 disabled:opacity-40"
              >
                {sharing === "linkedin" ? "…" : "Share to LinkedIn"}
              </button>
              <button
                disabled={!img || sharing !== null}
                onClick={shareToInstagram}
                className="rounded-xl bg-ink px-3 py-3 text-sm font-bold text-lime transition hover:brightness-125 disabled:opacity-40"
              >
                {sharing === "instagram" ? "…" : "Share to Instagram"}
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-white/60">
              Instagram has no direct web share — on mobile it opens your
              share sheet; on desktop we download the image and copy your
              caption for you to post manually.
            </p>
          </section>
        </div>

        <footer className="mt-12 text-center text-xs text-white/75">
          Made for builders • Hacker House Goa 2026 • Everything renders in your browser.
        </footer>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold tracking-wide text-white/70">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-sm outline-none placeholder:text-white/40 focus:border-lime"
      />
    </label>
  );
}
