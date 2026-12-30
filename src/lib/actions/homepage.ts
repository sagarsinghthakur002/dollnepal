"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase/admin";
import { requireAdminSession } from "@/lib/actions/auth";
import { homepageRef, parseHomepage } from "@/lib/data/homepage";
import { LIMITS, type HeroCopy, type HomepageContent } from "@/lib/homepage";

type Result = { ok: true; content: HomepageContent } | { ok: false; error: string };

class InputError extends Error {}

function text(raw: unknown, label: string, max: number, required = true): string {
  if (typeof raw !== "string") throw new InputError(`${label} is invalid.`);
  const value = raw.replace(/\r\n/g, "\n").trim();
  if (required && !value) throw new InputError(`${label} cannot be empty.`);
  if (value.length > max) throw new InputError(`${label} must be ${max} characters or fewer.`);
  return value;
}

function cleanCopy(input: HeroCopy): HeroCopy {
  const title = text(input?.title, "Hero title", LIMITS.title);
  const highlight = text(input.highlight, "Gold words", LIMITS.highlight, false);
  if (highlight && !title.includes(highlight)) throw new InputError("Gold words must appear exactly in the title.");
  return { title, highlight, description: text(input.description, "Hero description", LIMITS.description) };
}

/** Admin check, then an atomic read-change-write, then refresh the homepage. */
async function change(apply: (content: HomepageContent) => HomepageContent): Promise<Result> {
  try {
    await requireAdminSession();
  } catch {
    return { ok: false, error: "Your admin session has expired. Please log in again." };
  }
  try {
    const content = await adminDb.runTransaction(async (tx) => {
      const ref = homepageRef();
      const next = apply(parseHomepage((await tx.get(ref)).data()));
      tx.set(ref, next);
      return next;
    });
    revalidatePath("/");
    revalidatePath("/admin/homepage");
    revalidatePath("/admin/hero");
    return { ok: true, content };
  } catch (err) {
    if (err instanceof InputError) return { ok: false, error: err.message };
    console.error("Homepage save failed:", err);
    return { ok: false, error: "Could not save to the database. Please try again." };
  }
}

export async function saveNormalContentAction(input: HeroCopy & { visible: boolean }): Promise<Result> {
  return change((content) => {
    if (typeof input?.visible !== "boolean") throw new InputError("Visibility setting is invalid.");
    return { ...content, normal: cleanCopy(input), visible: input.visible };
  });
}

export async function saveCampaignAction(input: HeroCopy & { id: string | null; name: string }): Promise<Result> {
  return change((content) => {
    const name = text(input?.name, "Campaign name", LIMITS.name);
    const campaign = { id: input.id ?? randomUUID(), name, ...cleanCopy(input) };
    if (input.id) {
      if (!content.campaigns.some((c) => c.id === input.id)) throw new InputError("That campaign no longer exists.");
      return { ...content, campaigns: content.campaigns.map((c) => (c.id === input.id ? campaign : c)) };
    }
    if (content.campaigns.length >= LIMITS.campaigns) throw new InputError(`You can save up to ${LIMITS.campaigns} campaigns.`);
    return { ...content, campaigns: [...content.campaigns, campaign] };
  });
}

/** `null` returns the homepage to the normal content. */
export async function activateCampaignAction(id: string | null): Promise<Result> {
  return change((content) => {
    if (id !== null && !content.campaigns.some((c) => c.id === id)) throw new InputError("That campaign no longer exists.");
    return { ...content, activeCampaignId: id };
  });
}

export async function deleteCampaignAction(id: string): Promise<Result> {
  return change((content) => ({
    ...content,
    campaigns: content.campaigns.filter((c) => c.id !== id),
    activeCampaignId: content.activeCampaignId === id ? null : content.activeCampaignId,
  }));
}
