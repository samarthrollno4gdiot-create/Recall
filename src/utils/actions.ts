import type { MemoryItem } from "../types";

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : null;
}

export function sanitizePhone(raw: string): string {
  return raw.replace(/[^0-9+]/g, "");
}

export function buildWhatsAppUrl(rawPhone: string, callingCode = "1"): string | null {
  const digits = rawPhone.replace(/[^0-9]/g, "");
  if (!digits) return null;
  const trimmed = rawPhone.trim();
  const hasExplicitCountry = trimmed.startsWith("+") || digits.length > 10;
  const withCountry = hasExplicitCountry ? digits : `${callingCode}${digits}`;
  return `https://wa.me/${withCountry}`;
}

export function buildMapsUrl(address: string, provider = "google"): string {
  const q = encodeURIComponent(address);
  switch (provider) {
    case "apple":
      return `https://maps.apple.com/?q=${q}`;
    case "openstreetmap":
      return `https://www.openstreetmap.org/search?query=${q}`;
    case "waze":
      return `https://waze.com/ul?q=${q}&navigate=yes`;
    case "naver":
      return `https://map.naver.com/p/search/${q}`;
    case "amap":
      return `https://uri.amap.com/search?keyword=${q}`;
    case "google":
    default:
      return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsDate(iso: string): string | null {
  const d = new Date(iso.length === 10 ? `${iso}T09:00:00` : iso);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

export function downloadCalendarIcs(item: MemoryItem, isoDate: string, label?: string): void {
  const dtStart = formatIcsDate(isoDate);
  if (!dtStart) return;
  const startDate = new Date(isoDate.length === 10 ? `${isoDate}T09:00:00` : isoDate);
  const nextDay = new Date(startDate.getTime() + 86400000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const dtEnd = `${nextDay.getUTCFullYear()}${pad(nextDay.getUTCMonth() + 1)}${pad(nextDay.getUTCDate())}`;

  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Recall//Zero-Folder Brain Dump//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${item.id}@recall.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcsText(item.title)}`,
    `DESCRIPTION:${escapeIcsText([item.summary, label ? `Note: ${label}` : ""].filter(Boolean).join("\n"))}`,
    item.entities.addresses[0] ? `LOCATION:${escapeIcsText(item.entities.addresses[0])}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "reminder"}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function getDaysUntil(iso: string): number | null {
  const parsed = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  parsed.setHours(0, 0, 0, 0);
  return Math.round((parsed.getTime() - today.getTime()) / 86400000);
}

export function formatCountdownLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d ago`;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function getSoonestUpcoming(item: MemoryItem): { iso: string; label: string; daysAway: number } | null {
  let best: { iso: string; label: string; daysAway: number } | null = null;
  for (const d of item.entities.dates || []) {
    const days = getDaysUntil(d.iso);
    if (days === null || days < 0 || days > 21) continue;
    if (!best || days < best.daysAway) {
      best = { iso: d.iso, label: d.label, daysAway: days };
    }
  }
  return best;
}

export function formatExpiryRemaining(autoArchiveAt: string): string {
  const ms = new Date(autoArchiveAt).getTime() - Date.now();
  if (ms <= 0) return "Archiving now";
  const hrs = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  if (hrs >= 1) return `Auto-archives in ${hrs}h ${mins}m`;
  return `Auto-archives in ${Math.max(1, mins)}m`;
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

async function shareOrCopy(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<ShareOutcome> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to clipboard copy if share is blocked (e.g., iframe or desktop browser)
    }
  }
  const combined = payload.url && !payload.text.includes(payload.url)
    ? `${payload.text}\n${payload.url}`
    : payload.text;
  const ok = await copyToClipboard(combined);
  return ok ? "copied" : "failed";
}

export async function shareRecallApp(): Promise<ShareOutcome> {
  const url = typeof window !== "undefined" ? window.location.origin : "";
  return shareOrCopy({
    title: "Recall — Zero-Folder AI Brain Dump",
    text: "Stop texting yourself links, bills, and Wi-Fi passwords. Dump anything into Recall and find it in plain English.",
    url: isSafeHttpUrl(url) ? url : undefined,
  });
}

export function formatMemoryForShare(item: MemoryItem): string {
  const lines: string[] = [`${item.title} (${item.category})`];
  if (item.summary) lines.push(item.summary);
  if (item.entities.amounts[0]) lines.push(`Amount: ${item.entities.amounts[0]}`);
  if (item.entities.codes[0]) lines.push(`Code: ${item.entities.codes[0]}`);
  if (item.entities.phones[0]) lines.push(`Phone: ${item.entities.phones[0]}`);
  if (item.entities.addresses[0]) lines.push(`Address: ${item.entities.addresses[0]}`);
  if (item.entities.dates[0]) {
    const d = item.entities.dates[0];
    lines.push(`Date: ${d.label ? `${d.label} (${d.iso})` : d.iso}`);
  }
  const safeUrl = item.entities.urls[0] ? normalizeExternalUrl(item.entities.urls[0]) : null;
  if (safeUrl) lines.push(safeUrl);
  if (item.linkTldr && item.linkTldr.length > 0) {
    for (const bullet of item.linkTldr.slice(0, 2)) {
      lines.push(`• ${bullet}`);
    }
  }
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";
  lines.push("");
  lines.push(isSafeHttpUrl(appUrl) ? `Saved with Recall — ${appUrl}` : "Saved with Recall");
  return lines.join("\n");
}

export async function shareMemoryCard(item: MemoryItem): Promise<ShareOutcome> {
  return shareOrCopy({
    title: item.title,
    text: formatMemoryForShare(item),
  });
}

