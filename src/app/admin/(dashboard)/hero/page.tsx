import HeroManager from "@/components/admin/HeroManager";
import { getHeroSettings } from "@/lib/data/settings";
import { getHomepageContent } from "@/lib/data/homepage";
import { liveCopy } from "@/lib/homepage";

export const dynamic = "force-dynamic";

export default async function AdminHeroPage() {
  const hero = await getHeroSettings();
  const { title } = liveCopy(await getHomepageContent());
  return <HeroManager initial={hero} title={title} />;
}
