"use client";

import dynamic from "next/dynamic";

// Not needed for the first paint: load these after the page is interactive (keeps the initial JavaScript small).
const WhatsAppFloatButton = dynamic(() => import("@/components/WhatsAppFloatButton"), { ssr: false });
const PwaRegister = dynamic(() => import("@/components/PwaRegister"), { ssr: false });

export default function LazyWidgets() {
  return (
    <>
      <WhatsAppFloatButton />
      <PwaRegister />
    </>
  );
}
