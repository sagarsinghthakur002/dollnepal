"use client";

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { buildGeneralWhatsAppLink } from "@/lib/whatsapp";

export default function WhatsAppFloatButton() {
  const pathname = usePathname();
  // Cart and checkout have a sticky bottom bar on phones; sit above it.
  const aboveBar = pathname === "/cart" || pathname === "/checkout";
  return (
    <a
      href={buildGeneralWhatsAppLink("Hello DollNepal! I have a question.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with DollNepal on WhatsApp"
      className={`fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-soft transition-transform hover:scale-110 ${aboveBar ? "bottom-24 lg:bottom-5" : "bottom-5"}`}
    >
      <MessageCircle size={26} className="fill-white" />
    </a>
  );
}
