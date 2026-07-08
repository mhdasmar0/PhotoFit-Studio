import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — PassportPhoto.studio" },
      { name: "description", content: "How we handle your data. Spoiler: we don't. All passport photo processing happens in your browser." },
      { property: "og:title", content: "Privacy Policy" },
      { property: "og:url", content: "/privacy" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: June 2026</p>

      <section className="mt-8 space-y-6 text-foreground">
        <div>
          <h2 className="text-lg font-semibold">Your photos stay on your device</h2>
          <p className="mt-2 text-muted-foreground">
            Photofit.studio performs all image processing — face detection, background removal, cropping, resizing
            — entirely in your browser using WebAssembly and Canvas APIs. We never upload, store, or transmit your
            photos to any server.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">What we collect</h2>
          <p className="mt-2 text-muted-foreground">
            We use basic, privacy-respecting analytics to count visits and improve the site. We do not use cookies
            beyond what is strictly necessary, and we do not sell any personal data.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Advertising</h2>
          <p className="mt-2 text-muted-foreground">
            We display ads via Google AdSense to keep this tool free. Google may use cookies to serve relevant ads.
            You can opt out at <a className="text-primary underline" href="https://adssettings.google.com">Google Ad Settings</a>.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-semibold">Contact</h2>
          <p className="mt-2 text-muted-foreground">For any privacy question, use our contact page.</p>
        </div>
      </section>
    </div>
  );
}
