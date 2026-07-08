import { createFileRoute } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AdSlot } from "@/components/AdSlot";

const faqs = [
  { q: "Is the passport photo maker really free?", a: "Yes. PassportPhoto.studio is 100% free with no signup, no watermarks, and no hidden fees. We're supported by non-intrusive ads." },
  { q: "Do you upload my photo to a server?", a: "No. All image processing — face detection, background removal, resizing — happens directly in your browser. Your photo never leaves your device." },
  { q: "Which countries are supported?", a: "We support official passport, visa and ID photo sizes for the USA, UK, Canada, India, Sri Lanka and Australia. More countries are being added." },
  { q: "Will the photo be accepted by passport offices?", a: "Our presets follow each country's official specifications (dimensions, head-height ratio and 300 DPI). You're responsible for the original photo quality — face the camera, neutral expression, even lighting." },
  { q: "How do I print my passport photos?", a: "Use the 'Print sheet 4×6' button to generate a 4×6 inch JPG containing multiple copies of your photo. Print it at any photo lab or home printer on photo paper." },
  { q: "Can I use this passport size photo maker on my phone?", a: "Yes — the entire app is mobile-friendly. Upload from your camera roll or take a new photo right from your browser." },
  { q: "How does the background removal work?", a: "We use an open-source AI model that runs locally in your browser. The first time may take ~15 seconds to download the model; after that it's instant." },
  { q: "What file format should I download?", a: "JPG is the most widely accepted format for passport submissions. PNG is useful if you need a transparent or higher-quality version for editing." },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Passport Photo Maker" },
      { name: "description", content: "Answers about our free passport photo maker, visa photo maker, ID photo editor, supported countries, privacy and printing." },
      { property: "og:title", content: "FAQ — Passport Photo Maker" },
      { property: "og:description", content: "Common questions about creating passport, visa and ID photos online." },
      { property: "og:url", content: "/faq" },
    ],
    links: [{ rel: "canonical", href: "/faq" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    }],
  }),
  component: FAQPage,
});

function FAQPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Frequently Asked Questions</h1>
      <p className="mt-2 text-muted-foreground">Everything you need to know about our passport photo editor.</p>
      <AdSlot />
      <Accordion type="single" collapsible className="mt-6">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`item-${i}`}>
            <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
