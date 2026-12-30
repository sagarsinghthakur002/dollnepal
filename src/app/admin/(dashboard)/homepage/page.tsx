import HomepageManager from "@/components/admin/HomepageManager";
import { readHomepageContent } from "@/lib/data/homepage";

export const dynamic = "force-dynamic";

export default async function AdminHomepagePage() {
  let content;
  try {
    content = await readHomepageContent();
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
        Could not load the homepage settings. Please refresh the page to try again.
      </p>
    );
  }
  return <HomepageManager initial={content} />;
}
