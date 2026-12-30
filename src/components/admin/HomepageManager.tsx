"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import HeroTitle from "@/components/HeroTitle";
import { activateCampaignAction, deleteCampaignAction, saveCampaignAction, saveNormalContentAction } from "@/lib/actions/homepage";
import { LIMITS, liveCopy, type Campaign, type HeroCopy, type HomepageContent } from "@/lib/homepage";

type Draft = HeroCopy & { id: string | null; name: string };
type Result = Awaited<ReturnType<typeof activateCampaignAction>>;

const EMPTY: Draft = { id: null, name: "", title: "", highlight: "", description: "" };
const card = "space-y-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-black/5 sm:p-6";
const input = "w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-base focus:border-brand-pink-400 focus:outline-none sm:text-sm";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full brand-gradient-bg px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-full bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-200 disabled:opacity-50";

export default function HomepageManager({ initial }: { initial: HomepageContent }) {
  const [content, setContent] = useState(initial);
  const [normal, setNormal] = useState(initial.normal);
  const [visible, setVisible] = useState(initial.visible);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Success messages fade on their own; errors stay until the next action.
  useEffect(() => {
    if (!toast?.ok) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const active = content.campaigns.find((c) => c.id === content.activeCampaignId) ?? null;

  async function run(action: () => Promise<Result>, success: string, after?: (next: HomepageContent) => void) {
    setBusy(true);
    setToast(null);
    try {
      const result = await action();
      if (!result.ok) return setToast({ ok: false, text: result.error });
      setContent(result.content);
      after?.(result.content);
      setToast({ ok: true, text: success });
    } catch {
      setToast({ ok: false, text: "Could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const saveNormal = () =>
    run(
      () => saveNormalContentAction({ ...normal, visible }),
      active ? `Saved. The homepage is still showing “${active.name}”.` : "Saved. The homepage is updated.",
      (next) => setNormal(next.normal)
    );

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-neutral-900">Homepage Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Change the homepage heading and description for festivals and offers.</p>
      </div>

      {toast && (
        <p
          role={toast.ok ? "status" : "alert"}
          className={`fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-soft ${toast.ok ? "bg-emerald-600" : "bg-red-600"}`}
        >
          {toast.text}
        </p>
      )}

      <section className={card} aria-label="Live on homepage">
        <p className="text-xs font-semibold text-neutral-500">
          Live now: <span className="text-brand-pink-600">{active ? active.name : "Normal content"}</span>
          {!content.visible && " (hidden)"}
        </p>
        <Preview copy={liveCopy(content)} />
        {active && (
          <button type="button" className={secondary} disabled={busy} onClick={() => run(() => activateCampaignAction(null), "Back to normal content.")}>
            Return to normal content
          </button>
        )}
      </section>

      <form className={card} onSubmit={(e) => { e.preventDefault(); saveNormal(); }}>
        <h2 className="font-display text-base font-semibold text-neutral-900">Normal content</h2>
        <CopyFields id="normal" value={normal} onChange={setNormal} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-neutral-700">
          <input type="checkbox" role="switch" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-5 w-5 accent-brand-pink-600" />
          Show heading and description on the homepage ({visible ? "ON" : "OFF"})
        </label>
        <Preview copy={normal} />
        <button type="submit" disabled={busy} className={`${primary} w-full sm:w-auto`}>
          {busy && <Loader2 size={15} className="animate-spin" />}
          Save Changes
        </button>
      </form>

      <section className={card} aria-labelledby="campaigns-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="campaigns-title" className="font-display text-base font-semibold text-neutral-900">Saved Homepage Campaigns</h2>
          <button type="button" className={secondary} disabled={busy} onClick={() => setDraft(EMPTY)}>New campaign</button>
        </div>
        <p className="text-xs text-neutral-500">Campaigns go live only when you press Activate.</p>

        {content.campaigns.length === 0 && !draft && <p className="text-sm text-neutral-500">No campaigns yet.</p>}

        <ul className="divide-y divide-neutral-100">
          {content.campaigns.map((c: Campaign) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-neutral-900">
                  {c.name}
                  {c.id === content.activeCampaignId && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">Active</span>}
                </p>
                <p className="break-words text-xs text-neutral-500">{c.title}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {c.id !== content.activeCampaignId && (
                  <button type="button" className={secondary} disabled={busy} onClick={() => run(() => activateCampaignAction(c.id), `“${c.name}” is now live.`)}>Activate</button>
                )}
                <button type="button" className={secondary} disabled={busy} onClick={() => setDraft(c)}>Edit</button>
                <button
                  type="button"
                  className={`${secondary} !text-red-600`}
                  disabled={busy}
                  onClick={() => {
                    if (confirmId !== c.id) return setConfirmId(c.id);
                    run(() => deleteCampaignAction(c.id), "Campaign deleted.", () => {
                      setConfirmId(null);
                      if (draft?.id === c.id) setDraft(null);
                    });
                  }}
                >
                  {confirmId === c.id ? "Confirm delete" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>

        {draft && (
          <form
            className="space-y-4 border-t border-neutral-100 pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () => saveCampaignAction(draft),
                draft.id === content.activeCampaignId && draft.id ? "Campaign saved. The homepage is updated." : "Campaign saved. Press Activate to show it.",
                () => setDraft(null)
              );
            }}
          >
            <h3 className="text-sm font-semibold text-neutral-900">{draft.id ? "Edit campaign" : "New campaign"}</h3>
            <div>
              <label htmlFor="campaign-name" className="mb-1 block text-xs font-semibold text-neutral-600">Campaign name</label>
              <input id="campaign-name" className={input} required maxLength={LIMITS.name} placeholder="Valentine's Day 2027" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <CopyFields id="campaign" value={draft} onChange={(copy) => setDraft({ ...draft, ...copy })} />
            <Preview copy={draft} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className={primary}>Save campaign</button>
              <button type="button" className={secondary} onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function CopyFields<T extends HeroCopy>({ id, value, onChange }: { id: string; value: T; onChange: (next: T) => void }) {
  const label = "mb-1 block text-xs font-semibold text-neutral-600";
  return (
    <>
      <div>
        <label htmlFor={`${id}-title`} className={label}>Hero title</label>
        <input id={`${id}-title`} className={input} required maxLength={LIMITS.title} value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${id}-highlight`} className={label}>Gold words (optional, copy them from the title)</label>
        <input id={`${id}-highlight`} className={input} maxLength={LIMITS.highlight} value={value.highlight} onChange={(e) => onChange({ ...value, highlight: e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${id}-description`} className={label}>
          Hero description ({value.description.length}/{LIMITS.description})
        </label>
        <textarea id={`${id}-description`} className={input} required rows={4} maxLength={LIMITS.description} value={value.description} onChange={(e) => onChange({ ...value, description: e.target.value })} />
      </div>
    </>
  );
}

function Preview({ copy }: { copy: HeroCopy }) {
  return (
    <div className="rounded-2xl bg-brand-purple-700 p-5 text-white" aria-label="Preview">
      <p className="break-words font-display text-2xl font-semibold leading-tight">
        <HeroTitle title={copy.title} highlight={copy.highlight} />
      </p>
      <p className="mt-2 max-w-md whitespace-pre-line break-words text-sm text-white/90">{copy.description}</p>
    </div>
  );
}
