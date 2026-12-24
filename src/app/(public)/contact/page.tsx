"use client";

import { useState, type FormEvent } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextareaField, TextField } from "@/components/ui/field";

export default function ContactPage() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    setSent(true);
    setName("");
    setEmail("");
    setMessage("");
    toast.success("Message received. We'll reply shortly.");
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">Contact</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Get in touch.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            Questions about a booking, listing a hostel, or account help? Send us a note and our team will get back to you.
          </p>

          <dl className="mt-8 space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-pine">
                <Mail className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <dt className="text-xs text-ink-muted">Email</dt>
                <dd className="font-medium text-ink">support@seatnest.app</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-pine">
                <Phone className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <dt className="text-xs text-ink-muted">Phone</dt>
                <dd className="font-medium text-ink">+880 1711-000000</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-mist text-pine">
                <MapPin className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <dt className="text-xs text-ink-muted">Office</dt>
                <dd className="font-medium text-ink">Dhanmondi, Dhaka 1209, Bangladesh</dd>
              </div>
            </div>
          </dl>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-line bg-card p-6 shadow-card sm:p-8">
          {sent ? (
            <Alert tone="success" title="Thanks for reaching out">
              Your message has been logged. Our support team replies within one business day.
            </Alert>
          ) : null}
          <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
          <TextField label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          <TextareaField label="Message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" rows={5} required />
          <Button type="submit" variant="primary" size="lg" className="w-full">
            Send message
          </Button>
        </form>
      </div>
    </div>
  );
}
