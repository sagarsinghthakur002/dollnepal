import { Check, Circle, Radio } from "lucide-react";
import type { TrackingStep } from "@/lib/types";

// Fixed locale + zone so server and client render identical text (no hydration mismatch).
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kathmandu",
});

function formatTimestamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : timeFormat.format(new Date(t));
}

export default function TrackingTimeline({
  steps,
  isLive,
  demo = false,
  courierName = "Nepal Can Move",
}: {
  steps: TrackingStep[];
  isLive: boolean;
  demo?: boolean;
  courierName?: string;
}) {
  return (
    <div>
      <p className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
        <Radio size={12} className={isLive ? "text-emerald-500" : demo ? "text-brand-purple-500" : "text-neutral-400"} />
        {demo
          ? `Demo timeline for ${courierName} — placeholder API key active`
          : isLive
            ? `Live status from ${courierName}`
            : "Status updated by DollNepal"}
      </p>

      <ol className="space-y-0">
        {steps.map((step, i) => (
          <li key={step.key} className="relative flex gap-4 pb-8 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5 ${
                  step.done ? "bg-brand-pink-400" : "bg-neutral-200"
                }`}
              />
            )}
            <span
              className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                step.done ? "brand-gradient-bg text-white" : "bg-neutral-100 text-neutral-400"
              } ${step.current ? "ring-4 ring-brand-pink-100" : ""}`}
            >
              {step.done ? <Check size={16} /> : <Circle size={10} />}
            </span>
            <div className="pt-0.5">
              <p className={`font-display text-sm font-semibold ${step.done ? "text-neutral-900" : "text-neutral-400"}`}>
                {step.label}
              </p>
              <p className={`text-xs ${step.done ? "text-neutral-500" : "text-neutral-400"}`}>{step.description}</p>
              {step.done && formatTimestamp(step.timestamp) && (
                <p className="mt-0.5 text-xs font-medium text-brand-purple-600">{formatTimestamp(step.timestamp)}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
