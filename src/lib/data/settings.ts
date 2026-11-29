import { adminDb } from "@/lib/firebase/admin";
import type { HeroSettings } from "@/lib/types";

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

export async function getHeroSettings(): Promise<HeroSettings> {
  try {
    const doc = await adminDb.collection("settings").doc("hero").get();
    const data = doc.data();
    return {
      imageUrl: str(data?.imageUrl),
      imagePath: str(data?.imagePath),
      // Hero documents saved before the mobile banner existed simply have no mobile fields.
      mobileImageUrl: str(data?.mobileImageUrl),
      mobileImagePath: str(data?.mobileImagePath),
    };
  } catch {
    // Never break the homepage because of a settings read problem.
    return { imageUrl: null, imagePath: null, mobileImageUrl: null, mobileImagePath: null };
  }
}
