"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { requireAdminSession } from "@/lib/actions/auth";
import { deleteBlobQuietly, isVercelBlobUrl } from "@/lib/blob";
import type { HeroSettings } from "@/lib/types";

function cleanImageUrl(raw: string | null | undefined, label: string): string | null {
  const value = raw?.trim() || null;
  if (!value) return null;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Please enter a valid ${label} image URL (starting with https://).`);
  }
  if (parsed.protocol !== "https:") throw new Error(`The ${label} image URL must start with https://`);
  return value;
}

/** Only a path that really is on our Blob store is remembered for cleanup (never an arbitrary URL). */
const ownedPath = (url: string | null, path: string | null | undefined) => (url && path && isVercelBlobUrl(path) ? path : null);

/**
 * Set (or clear, with null) the homepage hero banners: the desktop/tablet banner and the optional
 * phone banner. A cleared mobile banner means phones show the desktop banner.
 */
export async function updateHeroSettingsAction(input: HeroSettings): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireAdminSession();

    const imageUrl = cleanImageUrl(input.imageUrl, "desktop");
    const mobileImageUrl = cleanImageUrl(input.mobileImageUrl, "mobile");

    const ref = adminDb.collection("settings").doc("hero");
    const existing = (await ref.get()).data();
    const previousPath = (existing?.imagePath as string | null | undefined) ?? null;
    const previousMobilePath = (existing?.mobileImagePath as string | null | undefined) ?? null;

    const imagePath = ownedPath(imageUrl, input.imagePath);
    const mobileImagePath = ownedPath(mobileImageUrl, input.mobileImagePath);

    await ref.set(
      { imageUrl, imagePath, mobileImageUrl, mobileImagePath, updatedAt: FieldValue.serverTimestamp() },
      { merge: true }
    );

    // Remove previously uploaded banners from Blob storage once replaced / cleared.
    if (previousPath && previousPath !== imagePath) await deleteBlobQuietly(previousPath);
    if (previousMobilePath && previousMobilePath !== mobileImagePath) await deleteBlobQuietly(previousMobilePath);

    revalidatePath("/");
    revalidatePath("/admin/hero");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update hero banner." };
  }
}
