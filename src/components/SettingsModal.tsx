import { useEffect } from "react";
import { Download, Globe, Moon, RotateCcw, Share2, Smartphone, Sun, Trash2, Type, X } from "lucide-react";
import type { AppSettings } from "../types";
import { PWAInstallButton } from "./PWAInstallButton";
import {
  COUNTRIES,
  CURRENCIES,
  LANGUAGES,
  MAP_PROVIDERS,
  getCountryPreset,
  getUiStrings,
  type LanguageCode,
} from "../utils/locale";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  onResetDemo: () => void;
  onExportBackup: () => void;
  onClearArchive: () => void;
  onShareApp: () => void;
  archiveCount: number;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onChangeSettings,
  onResetDemo,
  onExportBackup,
  onClearArchive,
  onShareApp,
  archiveCount,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const t = getUiStrings(settings.language as LanguageCode);
  const currentCountry = getCountryPreset(settings.country);

  const handleSelectCountry = (code: string) => {
    const preset = getCountryPreset(code);
    onChangeSettings({
      ...settings,
      country: preset.code,
      language: preset.language,
      currency: preset.currency,
      mapProvider: preset.mapProvider,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B0D11]/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
    >
      <div
        className="animate-recall-in w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] dark:border-[#242A36] bg-white dark:bg-[#12161D] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0F2F5] dark:border-[#1E2430] shrink-0">
          <h2 className="text-lg font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            {t.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] hover:text-[#111827] dark:text-[#8E96A4] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E2430]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Country, Language, Currency & Maps */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5] dark:text-[#A5B4FC]">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.regionTitle}</span>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="setting-country"
                className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                {t.country}
              </label>
              <select
                id="setting-country"
                value={settings.country}
                onChange={(e) => handleSelectCountry(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#818CF8]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name} (+{c.callingCode})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Picking a country updates language, currency, phone code (+{currentCountry.callingCode}), date format, and recommended map app.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="setting-language"
                  className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  {t.language}
                </label>
                <select
                  id="setting-language"
                  value={settings.language}
                  onChange={(e) => onChangeSettings({ ...settings, language: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#818CF8]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="setting-currency"
                  className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  {t.currency}
                </label>
                <select
                  id="setting-currency"
                  value={settings.currency}
                  onChange={(e) => onChangeSettings({ ...settings, currency: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#818CF8]"
                >
                  {CURRENCIES.map((cur) => (
                    <option key={cur.code} value={cur.code}>
                      {cur.symbol} {cur.code} — {cur.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="setting-maps"
                className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                {t.mapApp}
              </label>
              <select
                id="setting-maps"
                value={settings.mapProvider}
                onChange={(e) => onChangeSettings({ ...settings, mapProvider: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-[#E2E6EC] dark:border-[#252C3A] bg-[#F9FAFB] dark:bg-[#0D1117] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#818CF8]"
              >
                {MAP_PROVIDERS.map((mp) => (
                  <option key={mp.id} value={mp.id}>
                    {mp.name} — {mp.regionNote}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Appearance & Accessibility */}
          <div className="border-t border-[#F0F2F5] dark:border-[#1E2430] pt-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                  {t.appearance}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                  Light or dark canvas
                </div>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1A202B] shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeSettings({ ...settings, theme: "light" })}
                  aria-pressed={settings.theme === "light"}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors ${
                    settings.theme === "light"
                      ? "bg-white text-[#111827] shadow-xs"
                      : "text-[#5B6474] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSettings({ ...settings, theme: "dark" })}
                  aria-pressed={settings.theme === "dark"}
                  className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors ${
                    settings.theme === "dark"
                      ? "bg-[#0B0D11] text-white shadow-xs"
                      : "text-[#5B6474] dark:text-[#8E96A4] hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                  <Type className="w-4 h-4 text-[#5B6474] dark:text-[#8E96A4]" aria-hidden="true" />
                  <span>{t.bigText}</span>
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                  Scales typography cleanly for easier reading
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.bigText}
                onClick={() => onChangeSettings({ ...settings, bigText: !settings.bigText })}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                  settings.bigText ? "bg-[#4F46E5] dark:bg-[#818CF8]" : "bg-[#D1D5DB] dark:bg-[#2E3646]"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.bigText ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Install as Standalone App */}
          <div className="border-t border-[#F0F2F5] dark:border-[#1E2430] pt-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5] dark:text-[#A5B4FC]">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Install on your device</span>
            </div>
            <PWAInstallButton />
            <button
              type="button"
              onClick={onShareApp}
              className="w-full flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-[#E2E6EC] dark:border-[#262E3E] bg-white dark:bg-[#151A24] hover:border-[#4F46E5] dark:hover:border-[#818CF8] text-sm font-medium text-[#111827] dark:text-[#E5E7EB] transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#4F46E5] dark:text-[#A5B4FC]" aria-hidden="true" />
              <span>Share Recall with friends</span>
            </button>
            <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
              Runs full-screen on iPhone, Android, and desktop with offline access to saved memories. For your own custom domain, Apple App Store, or Google Play listing, export to GitHub and follow <span className="font-mono">DEPLOY.md</span>.
            </p>
          </div>

          {/* Data actions */}
          <div className="border-t border-[#F0F2F5] dark:border-[#1E2430] pt-5 space-y-2">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4] mb-2">
              Local data (stored in your browser)
            </div>
            <button
              type="button"
              onClick={onExportBackup}
              className="w-full flex items-center gap-2.5 h-10 px-3.5 rounded-xl text-sm font-medium text-[#111827] dark:text-[#E5E7EB] bg-[#F6F7F9] dark:bg-[#1A202B] hover:bg-[#EAEDF1] dark:hover:bg-[#242C3A] transition-colors"
            >
              <Download className="w-4 h-4 text-[#5B6474] dark:text-[#9CA3AF]" aria-hidden="true" />
              <span>Export backup (JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="w-full flex items-center gap-2.5 h-10 px-3.5 rounded-xl text-sm font-medium text-[#111827] dark:text-[#E5E7EB] bg-[#F6F7F9] dark:bg-[#1A202B] hover:bg-[#EAEDF1] dark:hover:bg-[#242C3A] transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-[#5B6474] dark:text-[#9CA3AF]" aria-hidden="true" />
              <span>Restore demo memories</span>
            </button>
            {archiveCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearArchive();
                  onClose();
                }}
                className="w-full flex items-center gap-2.5 h-10 px-3.5 rounded-xl text-sm font-medium text-[#DC2626] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A1417] hover:bg-[#FEE2E2] dark:hover:bg-[#381A1E] transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear archived items ({archiveCount})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
