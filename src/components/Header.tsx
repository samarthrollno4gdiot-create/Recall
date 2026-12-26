import { MessageSquare, Share2, SlidersHorizontal } from "lucide-react";
import type { ActiveView } from "../types";

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  soonCount: number;
  archiveCount: number;
  onOpenHeyo: () => void;
  onShareApp: () => void;
  onOpenSettings: () => void;
  labels?: {
    stream: string;
    soon: string;
    archive: string;
    settings: string;
  };
}

export function Header({
  activeView,
  onChangeView,
  soonCount,
  archiveCount,
  onOpenHeyo,
  onShareApp,
  onOpenSettings,
  labels,
}: HeaderProps) {
  const navItems: Array<{ id: ActiveView; label: string; count?: number }> = [
    { id: "stream", label: labels?.stream || "Stream" },
    { id: "soon", label: labels?.soon || "Soon", count: soonCount > 0 ? soonCount : undefined },
    { id: "archive", label: labels?.archive || "Archive", count: archiveCount > 0 ? archiveCount : undefined },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E5E7EB]/80 dark:border-[#1E232D]/90 bg-[#F6F7F9]/85 dark:bg-[#0B0D11]/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark with signature color accent */}
        <button
          type="button"
          onClick={() => onChangeView("stream")}
          className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0 bg-gradient-to-r from-[#1D4ED8] via-[#6D28D9] to-[#E11D48] dark:from-[#60A5FA] dark:via-[#A78BFA] dark:to-[#FB7185] bg-clip-text text-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded-md"
          aria-label="Recall home"
        >
          Recall
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-6">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex items-center gap-1.5 py-2 min-h-[40px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded-md ${
                  isActive
                    ? "text-[#111827] dark:text-white"
                    : "text-[#5B6474] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-[#E5E7EB]"
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      item.id === "soon"
                        ? "text-[#D97706] dark:text-[#FBBF24]"
                        : "text-[#6B7280] dark:text-[#8E96A4]"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#E11D48] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Signature colorful heyo button + Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenHeyo}
            className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-lg bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white hover:brightness-110 active:scale-[0.98] text-sm font-medium whitespace-nowrap shrink-0 shadow-sm shadow-[#4F46E5]/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D11]"
            aria-label="Chat with heyo"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>heyo</span>
          </button>
          <button
            type="button"
            onClick={onShareApp}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#5B6474] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-[#EAEDF1]/80 dark:hover:bg-[#1A1F29] shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
            aria-label="Share Recall"
            title="Share Recall"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#5B6474] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-[#EAEDF1]/80 dark:hover:bg-[#1A1F29] shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
            aria-label="Settings and accessibility"
            title="Settings"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
