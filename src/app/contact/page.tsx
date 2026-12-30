'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Info,
  MapPin,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useToast } from '@/components/toast';
import { FadeIn, RevealSection } from '@/components/motion';

const TOPICS = [
  'General inquiry',
  'Buying & orders',
  'Selling & applications',
  'Payments & checkout',
  'Account or listing issue',
] as const;

const HELP_TOPICS = [
  {
    icon: ShoppingBag,
    title: 'Buying & orders',
    desc: 'Questions about placing an order, delivery status, or printable invoices. Include your order ID if applicable.',
  },
  {
    icon: Store,
    title: 'Selling & approvals',
    desc: 'Need help with a seller application or listing moderation? Share your business name or listing title.',
  },
  {
    icon: ShieldCheck,
    title: 'Payments & account',
    desc: 'Questions about Stripe checkout in BDT, login access, or reporting an issue with a listing.',
  },
] as const;

const QUICK_LINKS = [
  { label: 'Browse Marketplace', href: '/listings' },
  { label: 'Become a Seller', href: '/become-a-seller' },
  { label: 'View Your Orders', href: '/dashboard/user/orders' },
  { label: 'Terms & Privacy', href: '/terms' },
  { label: 'About Bechedaw', href: '/about' },
] as const;

type FormErrors = {
  name?: string;
  email?: string;
  message?: string;
};

export default function Contact() {
  const toast = useToast();
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState<{ name: string; topic: string } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      next.message = 'Please share at least 10 characters so we understand how to help.';
    }
    return next;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.message) {
      messageRef.current?.focus();
      return;
    }

    const senderName = name.trim();
    const selectedTopic = topic;
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setSubmitted({ name: senderName, topic: selectedTopic });
      setName('');
      setEmail('');
      setMessage('');
      setTopic(TOPICS[0]);
      setErrors({});
      toast('Your message is ready. Online delivery is not yet available.');
    }, 250);
  };

  const resetForm = () => {
    setSubmitted(null);
    setErrors({});
  };

  return (
    <div className="overflow-x-clip">
      {/* Editorial Header */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <FadeIn y={6} delay={0}>
            <span className="section-eyebrow">Contact Bechedaw</span>
          </FadeIn>
          <FadeIn y={12} delay={0.05}>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              Get in touch with Bechedaw.
            </h1>
          </FadeIn>
          <FadeIn y={10} delay={0.1}>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base md:text-lg">
              Have a question about an order, listing, seller application, or your account? Review
              the helpful topics and quick links below, or prepare your message using the form.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Main Contact Grid */}
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-10">
        {/* Primary Form Column */}
        <RevealSection className="min-w-0 lg:order-2 lg:col-span-7">
          <div className="card p-6 sm:p-8">
            {submitted ? (
              <div className="py-4 text-center sm:py-8">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
                  <CheckCircle2 size={28} />
                </span>
                <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
                  Your message is ready
                </h2>
                <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-stone-600 sm:text-base">
                  Thank you, <span className="font-semibold text-slate-900">{submitted.name}</span>.
                  Your note regarding{' '}
                  <span className="font-semibold text-slate-900">{submitted.topic}</span> passed
                  validation in your browser.
                </p>
                <div className="mx-auto mt-5 max-w-md rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-left text-xs leading-relaxed text-amber-950 sm:text-sm">
                  <p className="flex items-start gap-2">
                    <Info size={16} className="mt-0.5 shrink-0 text-amber-700" />
                    <span>
                      Backend contact submission is not yet available, so this message was{' '}
                      <strong className="font-semibold">not sent or saved</strong> on our server.
                      For order or account actions, please use the quick links on this page.
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-outline mt-6 min-h-[44px]"
                >
                  <RotateCcw size={16} /> Prepare another message
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 border-b border-stone-200 pb-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                    <MessageSquare size={19} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Prepare a message</h2>
                    <p className="mt-1 text-sm text-stone-500">
                      Choose a topic and include helpful details. Form validation runs locally in
                      your browser.
                    </p>
                  </div>
                </div>

                <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="contact-topic" className="label">
                      Topic
                    </label>
                    <select
                      id="contact-topic"
                      name="topic"
                      className="input"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="label">
                        Full name <span className="text-red-500">*</span>
                      </label>
                      <input
                        ref={nameRef}
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your name"
                        value={name}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'contact-name-error' : undefined}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        className={`input ${
                          errors.name
                            ? '!border-red-400 focus:!border-red-500 focus:!ring-red-100'
                            : ''
                        }`}
                      />
                      {errors.name && (
                        <p
                          id="contact-name-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                        >
                          <AlertCircle size={13} className="shrink-0" />
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="label">
                        Email address <span className="text-red-500">*</span>
                      </label>
                      <input
                        ref={emailRef}
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'contact-email-error' : undefined}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        className={`input ${
                          errors.email
                            ? '!border-red-400 focus:!border-red-500 focus:!ring-red-100'
                            : ''
                        }`}
                      />
                      {errors.email && (
                        <p
                          id="contact-email-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                        >
                          <AlertCircle size={13} className="shrink-0" />
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <label htmlFor="contact-message" className="label">
                        Message <span className="text-red-500">*</span>
                      </label>
                      <span className="text-xs text-stone-400">
                        {message.trim().length} characters
                      </span>
                    </div>
                    <textarea
                      ref={messageRef}
                      id="contact-message"
                      name="message"
                      rows={5}
                      placeholder="Describe your question, order ID, or listing title…"
                      value={message}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={
                        errors.message ? 'contact-message-error' : 'contact-message-hint'
                      }
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) {
                          setErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      className={`input resize-y ${
                        errors.message
                          ? '!border-red-400 focus:!border-red-500 focus:!ring-red-100'
                          : ''
                      }`}
                    />
                    {errors.message ? (
                      <p
                        id="contact-message-error"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                      >
                        <AlertCircle size={13} className="shrink-0" />
                        {errors.message}
                      </p>
                    ) : (
                      <p id="contact-message-hint" className="mt-1.5 text-xs text-stone-500">
                        Please include relevant details like a product link or order reference.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs leading-relaxed text-stone-600">
                    <p className="flex items-start gap-2">
                      <Info size={15} className="mt-0.5 shrink-0 text-stone-500" />
                      <span>
                        Backend contact submission is not yet enabled. Submitting this form only
                        validates your message in the browser and does not send an email or store
                        data.
                      </span>
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-primary min-h-[46px] w-full sm:w-auto sm:!px-8"
                  >
                    <CheckCircle2 size={16} />
                    {busy ? 'Checking message…' : 'Prepare Message'}
                  </button>
                </form>
              </>
            )}
          </div>
        </RevealSection>

        {/* Contact Info & Helpful Guidance Column */}
        <div className="min-w-0 space-y-6 lg:order-1 lg:col-span-5">
          {/* Service Area & Support Status */}
          <RevealSection>
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">Marketplace location</h2>
              <p className="mt-1 text-sm text-stone-500">
                Direct email and phone support channels are not yet configured for this
                deployment.
              </p>

              <ul className="mt-5 space-y-4">
                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/80">
                    <MapPin size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Service region
                    </p>
                    <p className="text-sm font-semibold text-slate-900">Dhaka, Bangladesh</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-600 ring-1 ring-stone-200">
                    <Info size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Online inquiries
                    </p>
                    <p className="text-xs leading-relaxed text-stone-600 sm:text-sm">
                      Please use your Buyer, Seller, or Admin dashboard to track orders, seller
                      applications, and notifications directly.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </RevealSection>

          {/* What You Can Contact Us About */}
          <RevealSection delay={0.06}>
            <div className="rounded-2xl border border-stone-200 bg-stone-100/75 p-6">
              <div className="flex items-center gap-2">
                <HelpCircle size={18} className="text-brand-700" />
                <h2 className="text-lg font-bold text-slate-900">How we can help</h2>
              </div>
              <ul className="mt-4 space-y-4">
                {HELP_TOPICS.map(({ icon: Icon, title, desc }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-stone-200">
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-stone-600 sm:text-sm">
                        {desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </RevealSection>

          {/* Quick Help Links */}
          <RevealSection delay={0.1}>
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">Quick links</h2>
              <ul className="mt-3 divide-y divide-stone-100">
                {QUICK_LINKS.map(({ label, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={true}
                      className="group flex items-center justify-between gap-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-brand-800"
                    >
                      <span>{label}</span>
                      <ArrowRight
                        size={15}
                        className="shrink-0 text-stone-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-700"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </RevealSection>
        </div>
      </div>
    </div>
  );
}
