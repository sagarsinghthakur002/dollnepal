/** Homepage hero text: types, defaults and limits (safe to import from server and client code). */
export interface HeroCopy {
  title: string;
  highlight: string; // part of the title shown in gold; may be empty
  description: string;
}

export interface Campaign extends HeroCopy {
  id: string;
  name: string;
}

export interface HomepageContent {
  normal: HeroCopy;
  visible: boolean; // show the heading and description on the homepage
  campaigns: Campaign[];
  activeCampaignId: string | null; // null = normal content
}

export const LIMITS = { name: 60, title: 120, highlight: 60, description: 500, campaigns: 30 };

export const DEFAULT_HOMEPAGE: HomepageContent = {
  normal: {
    title: "Gifts that say it, cutely.",
    highlight: "it, cutely.",
    description:
      "Premium dolls, fresh bouquets, curated gift boxes and combo hampers — handpicked in Kathmandu, delivered across Nepal via Nepal Can Move, or shipped with love to the Nepali diaspora abroad.",
  },
  visible: true,
  campaigns: [],
  activeCampaignId: null,
};

/** What the homepage shows right now. */
export function liveCopy(content: HomepageContent): HeroCopy {
  return content.campaigns.find((c) => c.id === content.activeCampaignId) ?? content.normal;
}
