import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — PassportPhoto.studio" },
      { name: "description", content: "We make a free, private, browser-based passport photo maker for everyone." },
      { property: "og:title", content: "About PassportPhoto.studio" },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">About PassportPhoto.studio</h1>
      <p className="mt-4 text-muted-foreground">
        We built PhotoFit.studio because making a passport photo shouldn't cost $20 or require uploading your face
        to a stranger's server. Our tool runs entirely in your browser using modern WebAssembly AI models — so it's
        fast, private, and free.
      </p>
      <p className="mt-4 text-muted-foreground">
        We support official sizes for the USA, UK, Canada, India, Sri Lanka and Australia, and we're constantly
        expanding. If your country is missing, <Link to="/contact" className="text-primary underline">let us know</Link>.
      </p>
    </div>
  );
}
