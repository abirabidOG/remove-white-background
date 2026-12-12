import { Link } from "react-router-dom";
import {
  Shapes,
  Contrast,
  Camera,
  ArrowRight,
  Layers,
  Maximize2,
  Zap,
} from "lucide-react";

interface CrossLinkItem {
  id: string;
  href: string;
  title: string;
  cta: string;
  icon: "logo" | "resize" | "webp";
  isLive: boolean;
}

const CROSS_LINKS: CrossLinkItem[] = [
  {
    id: "logo-kit",
    href: "/logo-kit",
    title: "Need the right logo files too? Try Logo File Kit",
    cta: "Open Logo File Kit",
    icon: "logo",
    isLive: true,
  },
  {
    id: "image-resizer",
    href: "/image-resizer",
    title: "Need the right image size too? Try Image Resizer",
    cta: "Open Image Resizer",
    icon: "resize",
    isLive: true,
  },
  {
    id: "webptools",
    href: "/webptools",
    title: "Need lighter images too? Try WEBPTools",
    cta: "Open WEBPTools",
    icon: "webp",
    isLive: true,
  },
];

export default function SeoSection() {
  const visibleLinks = CROSS_LINKS.filter((item) => item.isLive);

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      <div className="rounded-2xl bg-[#F4F2EC] border border-[#E5E1D6] p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#176E64] border border-[#E5E1D6]">
            <span>Clean Alpha Channels</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B0B0D]">
            Your logo, transparent and ready for any background
          </h2>
          <p className="text-sm sm:text-base text-[#4F4E55] leading-relaxed">
            Dropping a JPEG or flat white PNG logo onto a dark website header, pitch deck slide,
            or colored product banner leaves a harsh white rectangle around your mark. Removing white
            pixels locally in the browser restores true transparency with smoothed 1-pixel edges so
            your artwork sits cleanly anywhere.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Live Threshold Tuning
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">200–255 brightness range</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Adjust how white counts as white in real time without re-uploading to catch off-white JPG artifacts.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Smooth Cutouts
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">1-pixel edge feathering</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Soften edges gently blends perimeter pixels and removes white halos so curves stay crisp.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E1D6] p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#176E64]">
              Batch Export
            </p>
            <p className="text-sm font-bold text-[#0B0B0D]">Up to 10 files at once</p>
            <p className="text-xs text-[#4F4E55] leading-relaxed">
              Inspect Before &amp; After on checkerboard for every image, then export single PNGs or all in one ZIP.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B0B0D]">
            When does white removal work best?
          </h2>
          <p className="text-sm sm:text-base text-[#4F4E55] leading-relaxed">
            Threshold-based background removal relies on brightness contrast rather than AI guessing—so knowing what works cleanest helps you get sharp results.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <Shapes className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Logos on plain white
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Brand marks, icons, hand-drawn signatures, and flat illustrations saved on solid white give razor-clean cutouts at the default 240 threshold.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <Contrast className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Dark marks read cleanest
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Strong separation between dark artwork and a white backdrop allows generous feathering without touching interior colors or fine details.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-6 space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF7F5] text-[#176E64]">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#0B0B0D]">
              Photos need a careful check
            </h3>
            <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
              Bright highlights inside a product or portrait (like white shirts or specular reflections) can turn transparent—slide threshold up toward 250 and inspect the preview.
            </p>
          </div>
        </div>
      </div>

      {visibleLinks.length > 0 && (
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#4F4E55] text-center">
            More Free Client-Side Tools
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleLinks.map((link) => (
              <Link
                key={link.id}
                to={link.href}
                className="group rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC] hover:bg-[#EBF7F5] hover:border-[#176E64]/40 p-5 flex flex-col justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
              >
                <div className="space-y-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#176E64] border border-[#E5E1D6]">
                    {link.icon === "logo" ? (
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    ) : link.icon === "resize" ? (
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Zap className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#0B0B0D] group-hover:text-[#176E64] transition-colors">
                    {link.title}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#176E64]">
                  <span>{link.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
