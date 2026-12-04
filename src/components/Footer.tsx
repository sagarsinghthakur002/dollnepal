"use client";

import InstallAppButton from "@/components/InstallAppButton";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, Music2, Send, Clock, MapPin } from "lucide-react";
import { SITE_INFO } from "@/lib/siteInfo";
import InstagramIcon from "@/components/icons/InstagramIcon";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    // Prototype UI only — wire this up to an email provider (Mailchimp, Brevo, etc.) later.
    setSubscribed(true);
    setEmail("");
  }

  return (
    <footer className="border-t border-brand-pink-100 bg-neutral-950 text-neutral-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-6 lg:px-8">
        <div className="md:col-span-2">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/logo.jpg" alt="DollNepal logo" width={44} height={44} className="h-11 w-11 rounded-full object-cover ring-2 ring-brand-gold-300" />
            <span className="font-display text-xl font-semibold text-white">DollNepal</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-400">
            DollNepal brings joy through premium dolls, fresh bouquets and curated gifts —
            crafted with love and delivered across Nepal, with shipping options for the
            Nepali diaspora abroad. Cute gifts, dolls, love — that&apos;s us.
          </p>

          <form onSubmit={handleSubscribe} className="mt-6 flex max-w-sm flex-col gap-2 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-full border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-brand-pink-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full brand-gradient-bg px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105"
            >
              <Send size={15} />
              Subscribe
            </button>
          </form>
          {subscribed && <p className="mt-2 text-xs font-medium text-brand-pink-300">Thanks! You&apos;re on the list 🎀</p>}
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/category/dolls" className="hover:text-brand-pink-300">Dolls</Link></li>
            <li><Link href="/category/bouquets" className="hover:text-brand-pink-300">Bouquets</Link></li>
            <li><Link href="/category/tumblers" className="hover:text-brand-pink-300">Tumblers</Link></li>
            <li><Link href="/category/combos" className="hover:text-brand-pink-300">Combos</Link></li>
            <li><Link href="/trending" className="hover:text-brand-pink-300">Trending</Link></li>
            <li><Link href="/my-orders" className="hover:text-brand-pink-300">My Orders</Link></li>
            <li><Link href="/track" className="hover:text-brand-pink-300">Track Order</Link></li>
            <li><InstallAppButton className="hover:text-brand-pink-300" /></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white">Help</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/help#how-to-order" className="hover:text-brand-pink-300">How to order</Link></li>
            <li><Link href="/help#delivery" className="hover:text-brand-pink-300">Delivery rates</Link></li>
            <li><Link href="/help#payment" className="hover:text-brand-pink-300">Payments</Link></li>
            <li><Link href="/track" className="hover:text-brand-pink-300">Track my order</Link></li>
            <li><Link href="/help#returns" className="hover:text-brand-pink-300">Returns</Link></li>
            <li><Link href="/help#gift-ideas" className="hover:text-brand-pink-300">Gift ideas</Link></li>
            <li><Link href="/send-gifts-to-nepal" className="hover:text-brand-pink-300">Send gifts to Nepal</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white">Get in touch</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a href="mailto:dollnepal.np@gmail.com" className="flex items-center gap-2 hover:text-brand-pink-300">
                <Mail size={16} /> dollnepal.np@gmail.com
              </a>
            </li>
            <li>
              <a href="tel:+9779761302887" className="flex items-center gap-2 hover:text-brand-pink-300">
                <Phone size={16} /> +977-9761302887
              </a>
            </li>
            <li className="flex items-center gap-2"><Clock size={16} /> {SITE_INFO.hours}</li>
            <li className="flex items-center gap-2"><MapPin size={16} /> {SITE_INFO.location}</li>
          </ul>

          <div className="mt-5 flex items-center gap-3">
            <a href={SITE_INFO.instagramUrl} aria-label="DollNepal on Instagram" className="rounded-full bg-neutral-900 p-2.5 ring-1 ring-neutral-700 transition-colors hover:text-brand-pink-300">
              <InstagramIcon size={18} />
            </a>
            <a href={SITE_INFO.tiktokUrl} aria-label="DollNepal on TikTok" className="rounded-full bg-neutral-900 p-2.5 ring-1 ring-neutral-700 transition-colors hover:text-brand-pink-300">
              <Music2 size={18} />
            </a>
          </div>
          <p className="mt-3 text-xs text-neutral-500">@dollnepal.np on Instagram &amp; TikTok</p>
        </div>
      </div>

      <div className="border-t border-neutral-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-neutral-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} DollNepal. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Accepted payments">
            {["eSewa", "Khalti", "Bank QR"].map((m) => (
              <span key={m} className="rounded-md bg-neutral-900 px-2 py-1 text-xs font-semibold text-neutral-300 ring-1 ring-neutral-700">{m}</span>
            ))}
          </div>
          <p className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-brand-pink-300">Privacy</Link>
            <Link href="/terms" className="hover:text-brand-pink-300">Terms</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
