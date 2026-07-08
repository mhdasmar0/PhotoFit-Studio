import { createFileRoute, Link } from "@tanstack/react-router";
import { PhotoMaker } from "@/components/PhotoMaker";
import { AdSlot } from "@/components/AdSlot";
import { Camera, Shield, Zap, Globe, Printer, ImageDown } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Passport Photo Maker Online Free — Visa & ID Photos" },
      { name: "description", content: "Make passport, visa and ID photos online for free. Auto face centering, white background, print sheets. Supports USA, UK, Canada, India, Sri Lanka, Australia." },
      { property: "og:title", content: "Passport Photo Maker Online Free" },
      { property: "og:description", content: "Free passport, visa and ID photo maker. 100% browser-based — no upload, no signup." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[var(--gradient-soft)]">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:pt-16 sm:pb-12">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> 100% free · No signup · Private
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Passport Photo Maker <span className="bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">Online Free</span>
            </h1>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Create perfect passport, visa & ID photos in seconds. Auto face detection, AI background removal, and
              official sizing for USA, UK, Canada, India, Sri Lanka & Australia, Mobile User

Use Desktop Mod To Better Experience.
            </p>
          </div>
        </div>
      </section>

      {/* Tool */}
      <section className="mx-auto -mt-2 max-w-6xl px-4 pb-10">
        <PhotoMaker />
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <AdSlot />
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold sm:text-3xl">A passport size photo maker that actually works</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-muted-foreground">
          Everything you need to produce an accepted passport, visa, or ID photo — without paying a studio.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { i: Camera, t: "Auto face centering", d: "Detects your face and crops to the official size and head-height ratio for each country." },
            { i: Shield, t: "Private by design", d: "All processing runs in your browser — your photo is never uploaded to any server." },
            { i: Zap, t: "AI background removal", d: "Replace any background with a clean, official white background in one click." },
            { i: Globe, t: "Country presets", d: "USA, UK, Canada, India, Sri Lanka, Australia — passport, visa and ID sizes built-in." },
            { i: Printer, t: "Printable sheets", d: "Generate a ready-to-print 4×6 inch sheet with multiple copies on one page." },
            { i: ImageDown, t: "JPG & PNG export", d: "Download in 300 DPI — the resolution accepted by passport offices worldwide." },
          ].map(({ i: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-secondary/40 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">How to make a passport photo online</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-4">
            {[
              ["1", "Upload", "Drag and drop a clear, front-facing photo."],
              ["2", "Choose country", "Pick your country and document type."],
              ["3", "Adjust", "Remove background, fine-tune brightness & framing."],
              ["4", "Download", "Save as JPG/PNG or generate a print sheet."],
            ].map(([n, t, d]) => (
              <div key={n} className="rounded-xl bg-card p-5 text-center shadow-[var(--shadow-card)]">
                <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground font-bold">{n}</div>
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 text-center">
        <h2 className="text-2xl font-bold">Frequently asked questions</h2>
        <p className="mt-2 text-muted-foreground">Quick answers about our visa photo maker and ID photo editor.</p>
        <Link to="/faq" className="mt-4 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          Read full FAQ →
        </Link>
      </section>
    </>
  );
}
