import { adminDb } from "@/lib/firebase/admin";
import { DEFAULT_HOMEPAGE, type HomepageContent } from "@/lib/homepage";

/** Stored outside `settings` (which is publicly readable) so unpublished campaigns stay private. */
export const homepageRef = () => adminDb.collection("siteContent").doc("homepage");

export function parseHomepage(data: Record<string, unknown> | undefined): HomepageContent {
  return { ...DEFAULT_HOMEPAGE, ...(data as Partial<HomepageContent> | undefined) };
}

/** Throws on failure: the admin must never edit defaults in place of content that failed to load. */
export async function readHomepageContent(): Promise<HomepageContent> {
  return parseHomepage((await homepageRef().get()).data());
}

/** For the public site: a database problem must not break the homepage. */
export async function getHomepageContent(): Promise<HomepageContent> {
  try {
    return await readHomepageContent();
  } catch (err) {
    console.error("Homepage content read failed:", err);
    return DEFAULT_HOMEPAGE;
  }
}
