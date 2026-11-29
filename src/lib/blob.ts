import { del, list } from "@vercel/blob";

const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

/** True for https URLs on the shop's Vercel Blob storage (the only place uploads are allowed to live). */
export function isVercelBlobUrl(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.hostname.endsWith(BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

/** Best-effort delete: a storage hiccup must never fail the order/hero update that triggered it. */
export async function deleteBlobQuietly(url: string | null | undefined): Promise<void> {
  if (!isVercelBlobUrl(url)) return;
  await del(url).catch(() => {});
}

/** Removes every payment screenshot ever uploaded for an order (including replaced / orphaned ones). */
export async function deleteOrderProofBlobs(orderId: string): Promise<void> {
  try {
    const { blobs } = await list({ prefix: `payment-proofs/${orderId}/`, limit: 50 });
    if (blobs.length) await del(blobs.map((b) => b.url));
  } catch {
    // Storage not configured / unreachable: nothing more we can do, and the order is already gone.
  }
}
