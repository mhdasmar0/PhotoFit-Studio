import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BLOG_POSTS } from "./blog.index";
import { AdSlot } from "@/components/AdSlot";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = BLOG_POSTS.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.post.title} | PassportPhoto.studio` },
          { name: "description", content: loaderData.post.excerpt },
          { property: "og:title", content: loaderData.post.title },
          { property: "og:description", content: loaderData.post.excerpt },
          { property: "og:type", content: "article" },
          { property: "og:url", content: `/blog/${loaderData.post.slug}` },
        ]
      : [{ title: "Blog post" }],
    links: loaderData ? [{ rel: "canonical", href: `/blog/${loaderData.post.slug}` }] : [],
    scripts: loaderData
      ? [{
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: loaderData.post.title,
            datePublished: loaderData.post.date,
            author: { "@type": "Organization", name: "PassportPhoto.studio" },
          }),
        }]
      : [],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Post not found</h1>
      <Link to="/blog" className="mt-4 inline-block text-primary underline">Back to blog</Link>
    </div>
  ),
  component: BlogPost,
});

function BlogPost() {
  const { post } = Route.useLoaderData();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground">← Back to blog</Link>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{post.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{new Date(post.date).toLocaleDateString()}</p>
      <AdSlot />
      <div className="prose mt-6 max-w-none text-base leading-relaxed text-foreground">
        {post.body.split("\n\n").map((p: string, i: number) => <p key={i} className="mb-4">{p}</p>)}
      </div>
      <div className="mt-10 rounded-xl border border-border bg-card p-5 text-center">
        <p className="font-semibold">Ready to make your photo?</p>
        <Link to="/" className="mt-3 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          Open the passport photo maker →
        </Link>
      </div>
    </article>
  );
}
