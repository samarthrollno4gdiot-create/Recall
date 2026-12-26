import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white text-xs font-medium hover:brightness-110 whitespace-nowrap shrink-0 transition-all"
            : "w-full flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white text-sm font-medium hover:brightness-110 transition-all"
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install Recall App</span>
      </button>
    );
  }

  // Fallback guide for iOS Safari & desktop browsers when beforeinstallprompt hasn't fired
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          compact
            ? "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#E2E6EC] dark:border-[#262E3E] bg-white/80 dark:bg-[#141923] text-[#111827] dark:text-[#E5E7EB] text-xs font-medium hover:border-[#4F46E5] whitespace-nowrap shrink-0 transition-colors"
            : "w-full flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#EEF2FF] dark:bg-[#1B2040] text-[#4338CA] dark:text-[#A5B4FC] hover:bg-[#E0E7FF] dark:hover:bg-[#232952] text-sm font-medium transition-colors"
        }
      >
        {isIOS ? (
          <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isIOS ? "Install on iPhone / iPad" : "Install as standalone app"}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D11]/55 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="How to install Recall"
        >
          <div
            className="animate-recall-in w-full max-w-sm rounded-2xl border border-[#E5E7EB] dark:border-[#242A36] bg-white dark:bg-[#12161D] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
                Install Recall
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-[#374151] dark:text-[#CBD5E1] list-decimal list-inside">
                <li>Tap the <strong>Share</strong> icon in Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> — Recall launches full-screen like a native app.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-[#374151] dark:text-[#CBD5E1] list-decimal list-inside">
                <li><strong>Android (Chrome):</strong> Tap <strong>⋮</strong> → <strong>Install app</strong>.</li>
                <li><strong>Desktop (Chrome / Edge):</strong> Click the install icon in the address bar (or <strong>⋮</strong> → <strong>Install page as app</strong>).</li>
                <li><strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-9 rounded-lg bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#0B0D11] text-sm font-medium"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
