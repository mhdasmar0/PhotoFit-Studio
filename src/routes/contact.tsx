import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — PassportPhoto.studio" },
      { name: "description", content: "Get in touch with the team behind the free online passport photo maker." },
      { property: "og:title", content: "Contact" },
      { property: "og:url", content: "/contact" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: Contact,
});

function Contact() {
  const [sending, setSending] = useState(false);
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const subject = encodeURIComponent(`[PassportPhoto.studio] ${f.get("subject") ?? "Hello"}`);
    const body = encodeURIComponent(`From: ${f.get("name")} <${f.get("email")}>\n\n${f.get("message")}`);
    setSending(true);
    window.location.href = `mailto:hello@passportphoto.studio?subject=${subject}&body=${body}`;
    setTimeout(() => {
      setSending(false);
      toast.success("Opening your email client…");
    }, 600);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">Contact us</h1>
      <p className="mt-2 text-muted-foreground">
        Questions, bug reports, country requests? Send us a note.
      </p>
      <form onSubmit={onSubmit} className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-6">
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" name="subject" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="message">Message</Label>
          <Textarea id="message" name="message" rows={6} required />
        </div>
        <Button type="submit" disabled={sending}>{sending ? "Opening…" : "Send message"}</Button>
      </form>
    </div>
  );
}
