import type { AppSettings, HeyoMessage, MemoryItem } from "../types";
import { DEMO_MEMORIES } from "../data/demoMemories";

const STORAGE_KEY_MEMORIES = "recall.memories.v1";
const STORAGE_KEY_SETTINGS = "recall.settings.v1";
const STORAGE_KEY_HEYO = "recall.heyo.v1";

export function loadMemories(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MEMORIES);
    if (!raw) return DEMO_MEMORIES;
    const parsed = JSON.parse(raw) as MemoryItem[];
    if (!Array.isArray(parsed)) return DEMO_MEMORIES;
    // Automatically archive memories whose 24h auto-expiry has passed
    const now = Date.now();
    return parsed.map((item) => {
      if (!item.archived && item.autoArchiveAt && new Date(item.autoArchiveAt).getTime() <= now) {
        return { ...item, archived: true };
      }
      return item;
    });
  } catch {
    return DEMO_MEMORIES;
  }
}

export function saveMemories(items: MemoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_MEMORIES, JSON.stringify(items));
  } catch {
    // If localStorage hits quota due to a huge data URL image, retry stripping large inline URLs
    try {
      const compact = items.map((item) =>
        item.attachment?.url && item.attachment.url.startsWith("data:") && item.attachment.url.length > 250000
          ? { ...item, attachment: { ...item.attachment, url: undefined } }
          : item
      );
      localStorage.setItem(STORAGE_KEY_MEMORIES, JSON.stringify(compact));
    } catch {
      // Best-effort storage
    }
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      return {
        theme: prefersDark ? "dark" : "light",
        bigText: false,
        country: "US",
        language: "en",
        currency: "USD",
        mapProvider: "google",
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === "dark" ? "dark" : "light",
      bigText: Boolean(parsed.bigText),
      country: typeof parsed.country === "string" ? parsed.country : "US",
      language: typeof parsed.language === "string" ? parsed.language : "en",
      currency: typeof parsed.currency === "string" ? parsed.currency : "USD",
      mapProvider: typeof parsed.mapProvider === "string" ? parsed.mapProvider : "google",
    };
  } catch {
    return {
      theme: "light",
      bigText: false,
      country: "US",
      language: "en",
      currency: "USD",
      mapProvider: "google",
    };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadHeyoMessages(): HeyoMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HEYO);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HeyoMessage[];
    return Array.isArray(parsed) ? parsed.slice(-50) : [];
  } catch {
    return [];
  }
}

export function saveHeyoMessages(messages: HeyoMessage[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_HEYO, JSON.stringify(messages.slice(-50)));
  } catch {
    // Ignore storage errors
  }
}

export function exportMemoriesBackup(items: MemoryItem[]): void {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `recall-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
