"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { UploadCloud, Trash2, Link2, Monitor, Smartphone, Loader2 } from "lucide-react";
import { updateHeroSettingsAction } from "@/lib/actions/settings";
import { HERO_FALLBACK_COLOR } from "@/lib/constants";
import type { HeroSettings } from "@/lib/types";

type Banner = { url: string; path: string | null };

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function HeroManager({ initial }: { initial: HeroSettings }) {
  const router = useRouter();
  const [desktop, setDesktop] = useState<Banner>({ url: initial.imageUrl ?? "", path: initial.imagePath });
  const [mobile, setMobile] = useState<Banner>({ url: initial.mobileImageUrl ?? "", path: initial.mobileImagePath });
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false); // an upload is in flight
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const dirty = (desktop.url.trim() || null) !== initial.imageUrl || (mobile.url.trim() || null) !== initial.mobileImageUrl;

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await updateHeroSettingsAction({
        imageUrl: desktop.url.trim() || null,
        imagePath: desktop.path,
        mobileImageUrl: mobile.url.trim() || null,
        mobileImagePath: mobile.path,
      });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        return;
      }
      setMessage({
        type: "ok",
        text: mobile.url.trim()
          ? "Hero banners saved — phones show the mobile banner, larger screens the desktop one."
          : desktop.url.trim()
            ? "Hero banner saved — it's live on the homepage (phones use it too, as no mobile banner is set)."
            : "Banners removed — the homepage uses the solid colour.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setDesktop({ url: initial.imageUrl ?? "", path: initial.imagePath });
    setMobile({ url: initial.mobileImageUrl ?? "", path: initial.mobileImagePath });
    setMessage(null);
  }

  const desktopUrl = desktop.url.trim();
  const mobileUrl = mobile.url.trim();
  const phoneShows = mobileUrl || desktopUrl;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-2xl font-semibold text-neutral-900">Hero banner</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Swap the homepage background for festivals (Dashain, Tihar, Holi…) anytime. Set a wide banner for computers and
        tablets, and optionally a taller one for phones. A dark overlay keeps the text readable on any picture.
      </p>

      {message && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`mt-4 rounded-xl px-4 py-2.5 text-sm ${message.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}
        >
          {message.text}
        </p>
      )}

      {/* Live previews of both layouts */}
      <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
        <figure className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-black/5">
          <div className="relative aspect-[12/5] w-full" style={{ backgroundColor: HERO_FALLBACK_COLOR }}>
            {desktopUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary uploaded / external URL
              <img src={desktopUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/15" />
            <div className="relative flex h-full flex-col justify-center px-5 text-white">
              <p className="font-display text-lg font-semibold sm:text-2xl">Gifts that say it, cutely.</p>
              <span className="mt-2 w-fit rounded-full brand-gradient-bg px-3 py-1.5 text-[11px] font-semibold">Explore the Shop</span>
            </div>
          </div>
          <figcaption className="flex items-center gap-1.5 px-4 py-2 text-xs text-neutral-500">
            <Monitor size={13} /> Computers &amp; tablets {desktopUrl ? "" : `— no image, solid ${HERO_FALLBACK_COLOR}`}
          </figcaption>
        </figure>

        <figure className="mx-auto w-44 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-black/5 sm:mx-0">
          <div className="relative aspect-[9/14] w-full" style={{ backgroundColor: HERO_FALLBACK_COLOR }}>
            {phoneShows && (
              // eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary uploaded / external URL
              <img src={phoneShows} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/45 to-black/25" />
            <div className="relative flex h-full flex-col justify-end px-3 pb-4 text-white">
              <p className="font-display text-sm font-semibold leading-tight">Gifts that say it, cutely.</p>
              <span className="mt-2 w-fit rounded-full brand-gradient-bg px-2.5 py-1 text-[10px] font-semibold">Explore the Shop</span>
            </div>
          </div>
          <figcaption className="flex items-center gap-1.5 px-3 py-2 text-xs text-neutral-500">
            <Smartphone size={13} /> Phones {mobileUrl ? "" : desktopUrl ? "(uses desktop)" : ""}
          </figcaption>
        </figure>
      </div>

      <div className="mt-6 space-y-6">
        <BannerEditor
          id="desktop"
          title="Desktop banner"
          icon={<Monitor size={16} />}
          hint="Wide image, about 1920×800. Shown on screens 768 px and wider."
          folder="hero"
          value={desktop}
          onChange={setDesktop}
          onBusy={setBusy}
          onError={(text) => setMessage({ type: "error", text })}
          removeLabel={`Remove (use ${HERO_FALLBACK_COLOR})`}
          disabled={saving}
        />
        <BannerEditor
          id="mobile"
          title="Mobile banner"
          optional
          icon={<Smartphone size={16} />}
          hint="Taller image, about 900×1200. Shown on phones. Leave empty to use the desktop banner."
          folder="hero/mobile"
          value={mobile}
          onChange={setMobile}
          onBusy={setBusy}
          onError={(text) => setMessage({ type: "error", text })}
          removeLabel="Remove (phones use the desktop banner)"
          disabled={saving}
        />
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={saving || busy || !dirty}
          onClick={save}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full brand-gradient-bg px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto"
        >
          {saving && <Loader2 size={15} className="animate-spin" />}
          {saving ? "Saving…" : "Save banners"}
        </button>
        {dirty && !saving && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 sm:w-auto"
          >
            Discard changes
          </button>
        )}
      </div>
    </div>
  );
}

function BannerEditor({
  id,
  title,
  icon,
  hint,
  folder,
  value,
  onChange,
  onBusy,
  onError,
  removeLabel,
  optional = false,
  disabled,
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  hint: string;
  folder: string;
  value: Banner;
  onChange: (next: Banner) => void;
  onBusy: (busy: boolean) => void;
  onError: (message: string) => void;
  removeLabel: string;
  optional?: boolean;
  disabled: boolean;
}) {
  const [progress, setProgress] = useState<number | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      onError("Use a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      onError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 8 MB.`);
      return;
    }
    setProgress(0);
    onBusy(true);
    try {
      const blob = await upload(`${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        onUploadProgress: (p) => setProgress(Math.round(p.percentage)),
      });
      onChange({ url: blob.url, path: blob.url });
    } catch {
      onError("Upload failed. Use a JPG/PNG/WebP image under 8 MB and try again.");
    } finally {
      setProgress(null);
      onBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-black/5 sm:p-6" aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="flex items-center gap-2 font-display text-base font-semibold text-neutral-900">
          {icon} {title}
          {optional && <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-500">Optional</span>}
        </h2>
        <p className="mt-1 text-xs text-neutral-500">{hint}</p>
      </div>

      <div>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-700 focus-within:ring-2 focus-within:ring-brand-pink-400 hover:bg-neutral-200">
          <UploadCloud size={16} />
          {value.url ? "Replace image" : "Upload from gallery"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFile} disabled={disabled || progress !== null} className="sr-only" />
        </label>
        {progress !== null && (
          <div className="mt-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full brand-gradient-bg transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-url`} className="mb-1 flex items-center gap-1 text-xs font-semibold text-neutral-600">
          <Link2 size={12} /> …or paste an image URL
        </label>
        <input
          id={`${id}-url`}
          type="url"
          value={value.url}
          onChange={(e) => onChange({ url: e.target.value, path: null })}
          placeholder="https://…"
          disabled={disabled}
          className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-base focus:border-brand-pink-400 focus:outline-none sm:text-sm"
        />
      </div>

      {value.url && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange({ url: "", path: null })}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
        >
          <Trash2 size={15} /> {removeLabel}
        </button>
      )}
    </section>
  );
}
