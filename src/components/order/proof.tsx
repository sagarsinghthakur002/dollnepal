"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { ImageUp, RotateCcw, X } from "lucide-react";
import { markPaymentSubmittedAction } from "@/lib/actions/orders";
import type { PayTab } from "@/lib/paymentMethods";
import { PROOF_ACCEPT, checkProofFile } from "@/lib/proofFile";

export type Proof = { file: File; contentType: "image/jpeg" | "image/png" };

/* ------------------------------------------------------------------ */
/* Upload + confirm the order                                          */
/* ------------------------------------------------------------------ */

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (/already paid|refunded|cancelled|order not found|invalid/i.test(msg) && !/vercel blob/i.test(msg)) return msg;
  return "Upload failed. Check your connection and tap the button to try again.";
}

/**
 * Uploads the screenshot to storage, then records it on the order (which moves the order to
 * "Verifying payment"). If the upload worked but saving failed, a retry reuses the uploaded file.
 */
export function useProofSubmit(orderId: string) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const uploaded = useRef<{ file: File; url: string } | null>(null);

  async function submit(proof: Proof, method: PayTab, after: "thank-you" | "stay") {
    if (phase !== "idle") return;
    setError(null);
    try {
      let url = uploaded.current?.file === proof.file ? uploaded.current.url : null;
      if (!url) {
        setPhase("uploading");
        setProgress(0);
        const safeName = proof.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const blob = await upload(`payment-proofs/${orderId}/${Date.now()}-${safeName}`, proof.file, {
          access: "public",
          handleUploadUrl: "/api/upload-proof",
          clientPayload: orderId,
          contentType: proof.contentType,
          onUploadProgress: (p) => setProgress(Math.round(p.percentage)),
        });
        url = blob.url;
        uploaded.current = { file: proof.file, url };
      }

      setPhase("saving");
      const result = await markPaymentSubmittedAction(orderId, method, url);
      if (!result.ok) {
        setError(result.error);
        setPhase("idle");
        return;
      }
      if (after === "thank-you") {
        router.push(`/order/${orderId}/thank-you`); // stay disabled while the next page loads
      } else {
        router.refresh();
        setPhase("idle");
      }
    } catch (err) {
      setError(friendlyError(err));
      setPhase("idle");
    }
  }

  return { phase, progress, error, submit };
}

/* ------------------------------------------------------------------ */
/* Screenshot picker with preview                                      */
/* ------------------------------------------------------------------ */

export function ProofUploader({ onChange, disabled }: { onChange: (proof: Proof | null) => void; disabled: boolean }) {
  const [selected, setSelected] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const urlRef = useRef<string | null>(null);

  // Free the preview's memory when the component goes away.
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  function setPreview(next: { file: File; url: string } | null) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = next?.url ?? null;
    setSelected(next);
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    const check = await checkProofFile(file);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setPreview({ file, url: URL.createObjectURL(file) });
    onChange({ file, contentType: check.contentType });
  }

  function clear() {
    setPreview(null);
    setError(null);
    onChange(null);
  }

  return (
    <div>
      {selected ? (
        <div className="rounded-2xl bg-neutral-50 p-3 ring-1 ring-neutral-200">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob: preview */}
          <img src={selected.url} alt="Preview of your payment screenshot" className="mx-auto max-h-64 rounded-xl object-contain" />
          <p className="mt-2 truncate text-center text-xs text-neutral-500">
            {selected.file.name} · {(selected.file.size / 1024 / 1024).toFixed(1)} MB
          </p>
          <div className="mt-2 flex justify-center gap-2">
            <label
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-700 ring-1 ring-neutral-200 focus-within:ring-2 focus-within:ring-brand-pink-400 ${
                disabled ? "pointer-events-none opacity-50" : "cursor-pointer hover:bg-neutral-100"
              }`}
            >
              <RotateCcw size={14} aria-hidden /> Change
              <input type="file" accept={PROOF_ACCEPT} className="sr-only" disabled={disabled} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <button
              type="button"
              onClick={clear}
              disabled={disabled}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-neutral-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              <X size={14} aria-hidden /> Remove
            </button>
          </div>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!disabled) void pick(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-brand-pink-500 ${
            dragging ? "border-brand-pink-500 bg-brand-pink-50" : "border-neutral-300 bg-white hover:border-brand-pink-400"
          } ${disabled ? "pointer-events-none opacity-50" : ""}`}
        >
          <ImageUp size={26} className="text-brand-pink-500" aria-hidden />
          <span className="text-sm font-semibold text-neutral-800">Add your payment screenshot</span>
          <span className="text-xs text-neutral-500">Tap to choose, or drop it here · JPG or PNG · up to 5 MB</span>
          <input type="file" accept={PROOF_ACCEPT} className="sr-only" disabled={disabled} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}


export type ProofPhase = "idle" | "uploading" | "saving";

/** Uploads the screenshot for an existing order and records it (order -> "Verifying payment"). */
export async function uploadAndSubmitProof(
  orderId: string,
  proof: Proof,
  method: PayTab,
  onPhase: (phase: ProofPhase, progress: number) => void
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    onPhase("uploading", 0);
    const safeName = proof.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const blob = await upload(`payment-proofs/${orderId}/${Date.now()}-${safeName}`, proof.file, {
      access: "public",
      handleUploadUrl: "/api/upload-proof",
      clientPayload: orderId,
      contentType: proof.contentType,
      onUploadProgress: (p) => onPhase("uploading", Math.round(p.percentage)),
    });
    onPhase("saving", 100);
    const result = await markPaymentSubmittedAction(orderId, method, blob.url);
    return result.ok ? { ok: true } : { ok: false, error: result.error };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export function SubmitProgress({ phase, progress }: { phase: "idle" | "uploading" | "saving"; progress: number }) {
  if (phase === "idle") return null;
  return (
    <div className="mt-3" role="status" aria-live="polite">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className="h-full brand-gradient-bg transition-all"
          style={{ width: phase === "saving" ? "100%" : `${Math.max(progress, 4)}%` }}
        />
      </div>
      <p className="mt-1.5 text-center text-xs text-neutral-500">
        {phase === "uploading" ? `Uploading your screenshot… ${progress}%` : "Confirming your payment with the shop…"}
      </p>
    </div>
  );
}

