import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

const shareSearchSchema = z.object({
  img: z.string().catch(""),
  name: z.string().catch(""),
  mode: z.enum(["frame", "card"]).catch("frame"),
});

export const Route = createFileRoute("/share")({
  validateSearch: shareSearchSchema,
  // loaderDeps + loader make the search params available to head() as
  // loaderData, which is what actually gets rendered server-side into
  // the page's <meta> tags before the HTML ever reaches the browser.
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => deps,
  head: ({ loaderData }) => {
    const img = loaderData?.img || "/og-default.png";
    const name = loaderData?.name?.trim();
    const mode = loaderData?.mode ?? "frame";
    const title =
      mode === "card"
        ? `${name ? `${name}'s` : "A builder's"} Hacker House Goa 2026 ID card`
        : `${name ? `${name}'s` : "My"} Hacker House Goa 2026 profile frame`;
    const description = "Made with the HH Goa 2026 Frame Generator — #FrameInGoa";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: img },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:image", content: img },
      ],
    };
  },
  component: SharePage,
});

function SharePage() {
  const { img, name, mode } = Route.useSearch();
  const hasImage = Boolean(img);

  return (
    <div className="min-h-screen bg-sunset text-white flex flex-col items-center justify-center px-4 py-16 text-center">
      <span className="inline-block rounded-full bg-lime px-4 py-1 text-xs font-bold tracking-widest text-ink">
        #FrameInGoa
      </span>

      {hasImage ? (
        <img
          src={img}
          alt={
            mode === "card"
              ? "Hacker House Goa 2026 Builder ID card"
              : "Hacker House Goa 2026 profile frame"
          }
          className="mt-6 w-full max-w-sm rounded-3xl shadow-2xl"
        />
      ) : (
        <p className="mt-6 text-white/70">No graphic found for this link.</p>
      )}

      <p className="mt-5 text-sm text-white/80">
        {name ? `${name} is` : "Someone is"} building at Hacker House Goa 2026 🌴
      </p>

      <Link
        to="/"
        className="mt-6 inline-block rounded-xl bg-lime px-5 py-3 text-sm font-bold text-ink transition hover:brightness-110"
      >
        Make your own #FrameInGoa
      </Link>
    </div>
  );
}
