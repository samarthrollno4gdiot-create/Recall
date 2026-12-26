import { CalendarClock, CalendarPlus, ChevronRight, X } from "lucide-react";
import type { MemoryItem } from "../types";
import { downloadCalendarIcs, formatCountdownLabel, getSoonestUpcoming } from "../utils/actions";

interface SoonBannerProps {
  items: MemoryItem[];
  onJumpToMemory: (id: string) => void;
  onDismiss: () => void;
  onSeeAllSoon: () => void;
  labels?: {
    happeningSoon: string;
    addIcs: string;
    seeAll: string;
  };
}

export function SoonBanner({
  items,
  onJumpToMemory,
  onDismiss,
  onSeeAllSoon,
  labels,
}: SoonBannerProps) {
  if (items.length === 0) return null;

  const topItem = items[0];
  const soonest = getSoonestUpcoming(topItem);
  if (!soonest) return null;

  return (
    <aside
      aria-label={labels?.happeningSoon || "Happening soon"}
      className="animate-recall-in rounded-2xl border border-[#FDE68A] dark:border-[#593F12] bg-gradient-to-r from-[#FFFBEB] via-[#FFF7ED] to-[#FFFBEB] dark:from-[#261B0B] dark:via-[#22170C] dark:to-[#1B1610] px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <button
        type="button"
        onClick={() => onJumpToMemory(topItem.id)}
        className="flex items-center gap-3 text-left min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded-lg"
      >
        <div
          className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#3A280E] text-[#D97706] dark:text-[#FBBF24] inline-flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <CalendarClock className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-[#B45309] dark:text-[#FBBF24] font-semibold">
            <span>{labels?.happeningSoon || "Happening soon"}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatCountdownLabel(soonest.daysAway)}
            </span>
            {items.length > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#92400E]/80 dark:text-[#FCD34D]/80 font-normal">
                  +{items.length - 1} more
                </span>
              </>
            )}
          </div>
          <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate group-hover:underline underline-offset-4 mt-0.5">
            {topItem.title}
            <span className="font-normal text-[#5B6474] dark:text-[#B4BAC5]">
              {" "}
              — {soonest.label}
            </span>
          </p>
        </div>
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => downloadCalendarIcs(topItem, soonest.iso, soonest.label)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#D97706] text-white hover:bg-[#B45309] dark:bg-[#F59E0B] dark:text-[#1C1202] dark:hover:bg-[#FBBF24] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
          aria-label={`Download calendar reminder for ${topItem.title}`}
        >
          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{labels?.addIcs || "Add .ics"}</span>
        </button>
        {items.length > 1 && (
          <button
            type="button"
            onClick={onSeeAllSoon}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium text-[#92400E] dark:text-[#FCD34D] hover:bg-black/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{labels?.seeAll || "See all"}</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss happening soon nudge"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#92400E]/70 dark:text-[#FCD34D]/70 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
