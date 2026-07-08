import { createFileRoute, Link } from "@tanstack/react-router";
import { AdSlot } from "@/components/AdSlot";

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  body: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "us-passport-photo-requirements-2026",
    title: "US Passport Photo Requirements 2026: Complete Guide",
    excerpt: "Size, head height, background, expression and common rejection reasons for US passport photos.",
    date: "2026-05-12",
    body: `The US Department of State requires a 2×2 inch (51×51 mm) color photo on a plain white or off-white background. The head must measure between 1 inch and 1 3/8 inches (25–35 mm) from the bottom of the chin to the top of the head. Use a recent (within 6 months) photo, look directly at the camera with a neutral expression, and remove glasses. Our passport photo maker enforces these dimensions automatically — just upload and download.`,
  },
  {
    slug: "uk-passport-photo-rules",
    title: "UK Passport Photo Rules Explained",
    excerpt: "UK passport photos must be 35×45 mm with head 29–34 mm. Here's how to nail every rule.",
    date: "2026-04-22",
    body: `The UK passport photo size is 35×45 mm. Your face from chin to crown must be between 29 mm and 34 mm. Background should be light grey or cream, with no shadows. Avoid head coverings unless for religious reasons. Our visa photo maker preset for the UK handles dimensions and background replacement automatically.`,
  },
  {
    slug: "indian-passport-photo-size",
    title: "Indian Passport Photo Size & Specifications",
    excerpt: "Make a compliant Indian passport photo: 35×45 mm, white background, 70–80% face coverage.",
    date: "2026-03-18",
    body: `Indian passport photos must be 35×45 mm with a plain white background. The face should occupy 70–80% of the frame, eyes open, mouth closed, ears visible. Avoid heavy makeup or jewellery that obscures features. Use our ID photo maker to crop and align automatically.`,
  },
  {
    slug: "how-to-take-passport-photo-at-home",
    title: "How to Take a Perfect Passport Photo at Home",
    excerpt: "Lighting, posture, camera distance and outfit tips to avoid rejection.",
    date: "2026-02-10",
    body: `You don't need a studio — just a smartphone, daylight from a window, and a plain wall. Stand 1.5 m from the wall to avoid shadows, hold the camera at eye level, and frame from chest up. Wear contrasting clothing against a light background. Then drop the photo into our passport photo editor to crop, center and replace the background.`,
  },
];

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Passport Photo Blog — Guides & Tips" },
      { name: "description", content: "Guides on passport, visa and ID photo requirements by country. Learn how to take and edit a compliant passport photo at home." },
      { property: "og:title", content: "Passport Photo Blog" },
      { property: "og:description", content: "Guides for passport, visa and ID photos by country." },
      { property: "og:url", content: "/blog" },
    ],
    links: [{ rel: "canonical", href: "/blog" }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Passport Photo Blog</h1>
      <p className="mt-2 text-muted-foreground">Guides, country requirements and tips for making compliant passport photos.</p>
      <AdSlot />
      <div className="mt-6 grid gap-4">
        {BLOG_POSTS.map((p) => (
          <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="block rounded-xl border border-border bg-card p-5 transition hover:shadow-[var(--shadow-card)]">
            <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString()}</p>
            <h2 className="mt-1 text-lg font-semibold">{p.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
