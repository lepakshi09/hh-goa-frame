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
  const [preview, setPreview] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [converting, setConverting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isHeic = (file: File) => {
    const type = file.type.toLowerCase();
    const name = file.name.toLowerCase();
    return (
      type === "image/heic" ||
      type === "image/heif" ||
      name.endsWith(".heic") ||
      name.endsWith(".heif")
    );
  };

  const loadImageFromBlob = (blob: Blob) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode-failed"));
        el.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error("read-failed"));
      reader.readAsDataURL(blob);
    });

  const handleFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    try {
      if (isHeic(file)) {
        // Most browsers (everything but Safari) can't decode HEIC/HEIF
        // through <img>/Image() at all — convert it to JPEG client-side
        // first. Dynamic import keeps the WASM decoder out of the main
        // bundle and avoids SSR issues (this lib is browser-only).
        setConverting(true);
        const heic2any = (await import("heic2any")).default;
        const converted = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.9,
        });
        const jpegBlob = (Array.isArray(converted) ? converted[0] : converted) as Blob;
        const el = await loadImageFromBlob(jpegBlob);
        setImg(el);
        return;
      }

      const el = await loadImageFromBlob(file);
      setImg(el);
    } catch {
      setError(
        "Couldn't read that photo. If it's a HEIC from iPhone, try again or export it as JPG/PNG first.",
      );
    } finally {
      setConverting(false);
    }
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

  const share = async () => {
    const c = canvasRef.current;
    if (!c) return;

    const caption =
      tab === "card"
        ? `Locked in for Hacker House Goa 2026 ${title ? `as a ${title}` : ""} 🌴 #FrameInGoa`
        : "Framed and ready for Hacker House Goa 2026 🌴🔥 #FrameInGoa";

    setSharing(true);
    try {
      const blob = await canvasToBlob(c);
      if (!blob) return;

      // Always go straight to X (both mobile and desktop) — no native
      // OS "share to any app" picker in between.
      if (cloudinaryConfigured) {
        try {
          const url = await uploadToCloudinary(blob);
          const shareLink = `${window.location.origin}/share?img=${encodeURIComponent(
            url,
          )}&name=${encodeURIComponent(name)}&mode=${tab}`;
          window.open(
            `https://twitter.com/intent/tweet?text=${encodeURIComponent(
              caption + " " + shareLink,
            )}`,
            "_blank",
            "noopener",
          );
          return;
        } catch {
          setError("Couldn't upload the image for preview — downloading instead.");
        }
      }

      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "hh-goa-2026.png";
      a.click();
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,
        "_blank",
        "noopener",
      );
    } finally {
      setSharing(false);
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
              <span className="font-display text-lg">
                {converting ? "Converting HEIC…" : "Upload your photo"}
              </span>
              <span className="mt-1 text-xs text-white/70">JPG, PNG or HEIC</span>
              <input
                id="photo"
                type="file"
                accept="image/*,.heic,.heif"
                className="hidden"
                disabled={converting}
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
                  {converting
                    ? "Converting your HEIC photo…"
                    : "Your framed image shows up here the moment you upload a photo."}
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />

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
              <button
                disabled={!img || sharing}
                onClick={share}
                className="w-full rounded-xl bg-ink px-4 py-3 text-sm font-bold text-lime transition hover:brightness-125 disabled:opacity-40"
              >
                {sharing ? "Preparing…" : "Share with #FrameInGoa"}
              </button>
            </div>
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
