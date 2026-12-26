import type {
  ExtractedDate,
  GroundedSource,
  HeyoMode,
  MemoryCategory,
  ExtractedEntities,
  MemoryItem,
} from "../types";
import { buildMapsUrl, normalizeExternalUrl } from "./actions";
import { parsePrimaryAmount } from "./categoryTheme";
import {
  convertCurrency,
  detectCurrencyFromString,
  formatMoney,
  getMapProviderName,
  type CurrencyCode,
  type MapProvider,
} from "./locale";

export interface LocalExtractInput {
  text: string;
  transcript?: string;
  file?: {
    kind: "image" | "pdf" | "audio" | "video";
    name: string;
    mimeType: string;
  };
  existingSummaries: Array<{
    id: string;
    title: string;
    category: MemoryCategory;
    summary: string;
    threadLabel?: string;
  }>;
}

export interface LocalExtractOutput {
  title: string;
  summary: string;
  transcript: string;
  category: MemoryCategory;
  entities: ExtractedEntities;
  linkTldr: string[];
  isTemporary: boolean;
  temporaryReason: string;
  relatedIds: string[];
  threadLabel: string;
}

export interface LocalSearchOutput {
  directAnswer: string;
  highlightValue: string;
  matchedIds: string[];
  confidence: "high" | "medium" | "low";
}

export interface LocalHeyoOutput {
  reply: string;
  citedIds: string[];
  sources: GroundedSource[];
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const WEEKDAY_MAP: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "what", "when",
  "where", "which", "who", "how", "why", "was", "were", "are", "is", "can",
  "you", "your", "my", "our", "their", "about", "into", "over", "after",
  "before", "just", "very", "much", "many", "some", "any", "did", "does",
  "saved", "save", "note", "notes", "memory", "memories", "card", "please",
  "tell", "show", "find", "give", "get", "me", "it", "in", "on", "at", "to",
  "of", "a", "an", "be", "as", "by", "or", "if", "so", "up", "last", "month",
]);

const SYNONYM_GROUPS: string[][] = [
  ["wifi", "wi-fi", "internet", "network", "router", "hotspot", "password", "passcode", "pw"],
  ["otp", "code", "pin", "verification", "passcode", "login", "token", "2fa", "locker"],
  ["bill", "bills", "receipt", "invoice", "electricity", "electric", "power", "utility", "water", "gas", "total", "paid", "payment", "amount", "cost", "price", "dinner", "restaurant", "spend", "spent"],
  ["plumber", "plumbing", "electrician", "doctor", "dentist", "contact", "phone", "number", "call", "whatsapp", "mechanic", "repair", "handyman", "service"],
  ["flight", "airline", "boarding", "airport", "ticket", "pnr", "travel", "trip", "departure", "gate"],
  ["hotel", "booking", "reservation", "checkin", "check-in", "stay", "room", "resort", "airbnb"],
  ["event", "reminder", "appointment", "meeting", "deadline", "expiry", "warranty", "due", "tomorrow", "upcoming", "schedule", "calendar"],
  ["link", "url", "article", "website", "blog", "guide", "read", "video", "youtube", "bookmark"],
  ["address", "location", "map", "maps", "street", "road", "avenue", "near", "directions", "place", "parking"],
  ["idea", "thought", "brainstorm", "plan", "draft", "list", "todo", "project"],
];

function unique(values: string[], limit = 6): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const clean = v.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function extractDates(text: string): ExtractedDate[] {
  const results: ExtractedDate[] = [];
  const seenIso = new Set<string>();
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const pushDate = (date: Date, label: string) => {
    if (Number.isNaN(date.getTime())) return;
    const iso = toIsoDate(date);
    if (seenIso.has(iso)) return;
    seenIso.add(iso);
    const diffDays = Math.round((date.getTime() - todayMidnight.getTime()) / 86400000);
    results.push({
      iso,
      label: label.trim().slice(0, 48) || iso,
      isUpcoming: diffDays >= 0 && diffDays <= 180,
    });
  };

  // Explicit ISO YYYY-MM-DD
  for (const match of text.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)) {
    const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    pushDate(d, match[0]);
  }

  // Month name + day (+ optional year), e.g., "Jan 14, 2027" or "28 Dec"
  const monthNames = Object.keys(MONTH_MAP).join("|");
  const mdyRegex = new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(20\\d{2}))?\\b`, "gi");
  for (const match of text.matchAll(mdyRegex)) {
    const month = MONTH_MAP[match[1].toLowerCase()];
    const day = Number(match[2]);
    if (month === undefined || day < 1 || day > 31) continue;
    let year = match[3] ? Number(match[3]) : now.getFullYear();
    const candidate = new Date(year, month, day);
    if (!match[3] && candidate.getTime() < todayMidnight.getTime() - 7 * 86400000) {
      year += 1;
    }
    pushDate(new Date(year, month, day), match[0]);
  }

  const dmyRegex = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})\\.?(?:,?\\s*(20\\d{2}))?\\b`, "gi");
  for (const match of text.matchAll(dmyRegex)) {
    const day = Number(match[1]);
    const month = MONTH_MAP[match[2].toLowerCase()];
    if (month === undefined || day < 1 || day > 31) continue;
    let year = match[3] ? Number(match[3]) : now.getFullYear();
    const candidate = new Date(year, month, day);
    if (!match[3] && candidate.getTime() < todayMidnight.getTime() - 7 * 86400000) {
      year += 1;
    }
    pushDate(new Date(year, month, day), match[0]);
  }

  // Relative phrases
  if (/\btomorrow\b/i.test(text)) {
    const d = new Date(todayMidnight);
    d.setDate(d.getDate() + 1);
    pushDate(d, "Tomorrow");
  }
  if (/\btoday\b/i.test(text) && results.length === 0) {
    pushDate(todayMidnight, "Today");
  }
  const inDaysMatch = text.match(/\bin\s+(\d{1,2})\s+days?\b/i);
  if (inDaysMatch) {
    const n = Number(inDaysMatch[1]);
    const d = new Date(todayMidnight);
    d.setDate(d.getDate() + n);
    pushDate(d, inDaysMatch[0]);
  }
  if (/\bnext\s+week\b/i.test(text)) {
    const d = new Date(todayMidnight);
    d.setDate(d.getDate() + 7);
    pushDate(d, "Next week");
  }
  const weekdayMatch = text.match(/\b(next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  if (weekdayMatch) {
    const targetDay = WEEKDAY_MAP[weekdayMatch[2].toLowerCase()];
    let delta = (targetDay - todayMidnight.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    const d = new Date(todayMidnight);
    d.setDate(d.getDate() + delta);
    pushDate(d, weekdayMatch[0]);
  }

  return results.slice(0, 3);
}

function extractCodes(text: string): string[] {
  const candidates: string[] = [];
  // Explicit labelled codes/passwords
  const labelledRegex = /\b(?:pass(?:word|code)?|pw|pin|otp|code|pnr|confirmation|booking(?:\s+ref)?|ref|key|gate|locker)\s*[:=#-]?\s*([A-Za-z0-9@#._\-!]{4,32})/gi;
  for (const m of text.matchAll(labelledRegex)) {
    const val = m[1].replace(/[.,;)]+$/, "");
    if (!/^(is|for|the|was|are|here|please|your|my|at|to)$/i.test(val)) {
      candidates.push(val);
    }
  }
  // Standalone 4-8 digit OTPs when OTP/code/verification appears nearby
  if (/\b(otp|verification|pin|passcode|wifi|wi-fi|code|2fa)\b/i.test(text)) {
    for (const m of text.matchAll(/\b\d{4,8}\b/g)) {
      candidates.push(m[0]);
    }
  }
  // Standalone uppercase alphanumeric booking codes (e.g. K9M4PX)
  for (const m of text.matchAll(/\b(?=[A-Z0-9]{6}\b)(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6}\b/g)) {
    candidates.push(m[0]);
  }
  return unique(candidates, 4);
}

function extractPhones(text: string): string[] {
  const matches: string[] = [];
  const phoneRegex = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]\d{3,5}(?:[\s.-]\d{2,4})?|\+\d{8,14}/g;
  for (const m of text.matchAll(phoneRegex)) {
    const raw = m[0].trim();
    const digits = raw.replace(/\D/g, "");
    // Avoid matching ISO dates (8 digits with dashes) or short numbers
    if (/^20\d{2}-\d{2}-\d{2}$/.test(raw)) continue;
    if (digits.length >= 7 && digits.length <= 15) {
      matches.push(raw);
    }
  }
  return unique(matches, 3);
}

function extractAmounts(text: string): string[] {
  const amounts: string[] = [];
  const regex = /(?:[$€£₹¥₩]|A\$|C\$|R\$|CHF|USD|EUR|GBP|INR|JPY|KRW|AUD|CAD|SGD|AED|SAR|BRL)\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|INR|JPY|KRW|AUD|CAD|SGD|AED|SAR|BRL|dollars|euros|rupees|pounds)/gi;
  for (const m of text.matchAll(regex)) {
    amounts.push(m[0].trim());
  }
  return unique(amounts, 3);
}

function extractUrls(text: string): string[] {
  const urls: string[] = [];
  for (const m of text.matchAll(/https?:\/\/[^\s)>"']+/gi)) {
    const cleaned = m[0].replace(/[.,;!?]+$/, "");
    const safe = normalizeExternalUrl(cleaned);
    if (safe) urls.push(safe);
  }
  if (urls.length === 0) {
    for (const m of text.matchAll(/\b(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|dev|app|co|ai|edu|gov|in|uk|jp|de|fr)(?:\/[^\s)>"']*)?/gi)) {
      if (m[0].includes("@")) continue;
      const safe = normalizeExternalUrl(m[0].replace(/[.,;!?]+$/, ""));
      if (safe) urls.push(safe);
    }
  }
  return unique(urls, 3);
}

function extractEmails(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  return unique(matches, 3);
}

function extractAddresses(text: string): string[] {
  const addresses: string[] = [];
  // Street address heuristic (number + words + suffix)
  const streetRegex = /\b\d{1,5}\s+[A-Za-z0-9.'-]+(?:\s+[A-Za-z0-9.'-]+){0,4}\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Way|Pl|Place|Ct|Court|Chome|Floor|Suite|Ste|Tower|Plaza|Sector|Block)\b(?:[.,]\s*[A-Za-z0-9.' -]{2,32})?/gi;
  for (const m of text.matchAll(streetRegex)) {
    addresses.push(m[0].trim().replace(/[.,]+$/, ""));
  }
  // Explicit "Address: ..." line
  const explicit = text.match(/\baddress\s*[:=-]\s*([^\n;]+)/i);
  if (explicit?.[1]) {
    addresses.unshift(explicit[1].trim().slice(0, 120));
  }
  return unique(addresses, 2);
}

function detectCategory(text: string, entities: ExtractedEntities, fileName = ""): MemoryCategory {
  const hay = `${text} ${fileName}`.toLowerCase();
  const scores: Record<MemoryCategory, number> = {
    "Password/Code": 0,
    "Bill/Receipt": 0,
    Contact: 0,
    Link: 0,
    "Event/Reminder": 0,
    Idea: 1, // baseline
  };

  if (entities.codes.length > 0) scores["Password/Code"] += 4;
  if (/\b(wi-?fi|password|passcode|otp|pin|verification|2fa|login|secret|locker|access code|gate code)\b/.test(hay)) {
    scores["Password/Code"] += 6;
  }

  if (entities.amounts.length > 0) scores["Bill/Receipt"] += 4;
  if (/\b(bill|receipt|invoice|paid|total|tax|subtotal|electricity|power|utility|rent|subscription|restaurant|dinner|cafe|order|refund|fee|payment)\b/.test(hay)) {
    scores["Bill/Receipt"] += 5;
  }

  if (entities.phones.length > 0 || entities.emails.length > 0) scores.Contact += 4;
  if (/\b(plumber|electrician|doctor|dentist|mechanic|call|whatsapp|contact|phone|number|agent|handyman|reception|support)\b/.test(hay)) {
    scores.Contact += 5;
  }

  if (entities.urls.length > 0) scores.Link += 5;
  if (/\b(article|blog|read later|video|youtube|tutorial|guide|docs|recipe|bookmark)\b/.test(hay)) {
    scores.Link += 3;
  }

  if (entities.dates.length > 0) scores["Event/Reminder"] += 4;
  if (/\b(flight|hotel|boarding|check-?in|appointment|meeting|reminder|remind|deadline|warranty|expiry|expires|due|party|dinner at|trip|tomorrow|next week)\b/.test(hay)) {
    scores["Event/Reminder"] += 5;
  }

  let best: MemoryCategory = "Idea";
  let bestScore = -1;
  for (const [cat, score] of Object.entries(scores) as Array<[MemoryCategory, number]>) {
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }
  return best;
}

function detectTemporary(text: string, category: MemoryCategory): { isTemporary: boolean; reason: string } {
  const hay = text.toLowerCase();
  if (/\botp\b|verification code|one[- ]time|2fa/.test(hay)) {
    return { isTemporary: true, reason: "One-time code detected" };
  }
  if (/\bparking\b|spot\s+[a-z0-9]|level\s+\d|garage/.test(hay)) {
    return { isTemporary: true, reason: "Temporary parking note" };
  }
  if (/\bguest\b.*wi-?fi|wi-?fi.*\bguest\b/.test(hay)) {
    return { isTemporary: true, reason: "Guest Wi-Fi password" };
  }
  if (/\bboarding pass\b|gate\s+[a-z0-9]{1,4}\b/.test(hay)) {
    return { isTemporary: true, reason: "Single-use boarding pass" };
  }
  if (/\blocker\b|pickup code|delivery code/.test(hay)) {
    return { isTemporary: true, reason: "Temporary pickup/locker code" };
  }
  if (category === "Password/Code" && /\btemp|temporary|today|tonight|expires\b/.test(hay)) {
    return { isTemporary: true, reason: "Short-lived code detected" };
  }
  return { isTemporary: false, reason: "" };
}

function buildCleanTitle(text: string, category: MemoryCategory, entities: ExtractedEntities, fileName?: string, fileKind?: string): string {
  const cleanedLines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/https?:\/\/\S+/gi, "").trim())
    .filter(Boolean);

  if (cleanedLines.length > 0) {
    const first = cleanedLines[0].replace(/^[-•*]\s*/, "");
    if (first.length >= 4 && first.length <= 58) return first;
    if (first.length > 58) return `${first.slice(0, 55).trim()}…`;
  }

  if (entities.urls[0]) {
    try {
      const host = new URL(entities.urls[0]).hostname.replace(/^www\./, "");
      return `Saved link · ${host}`;
    } catch {
      // fall through
    }
  }
  if (fileName) {
    const pretty = fileName.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").trim();
    if (pretty) return pretty.slice(0, 56);
  }
  if (fileKind === "audio") return "Voice note";
  if (fileKind === "image") return "Saved screenshot";
  if (fileKind === "pdf") return "Saved PDF document";
  return `${category} note`;
}

function buildSummary(text: string, entities: ExtractedEntities, fileKind?: string, fileName?: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean) {
    return clean.length > 180 ? `${clean.slice(0, 177).trim()}…` : clean;
  }
  const bits: string[] = [];
  if (fileKind === "audio") bits.push("Recorded audio saved locally for playback.");
  else if (fileKind === "image") bits.push(`Screenshot saved${fileName ? ` (${fileName})` : ""}.`);
  else if (fileKind === "pdf") bits.push(`PDF document saved${fileName ? ` (${fileName})` : ""}.`);
  else if (fileKind === "video") bits.push(`Video saved${fileName ? ` (${fileName})` : ""}.`);
  if (entities.amounts[0]) bits.push(`Amount: ${entities.amounts[0]}.`);
  if (entities.phones[0]) bits.push(`Phone: ${entities.phones[0]}.`);
  return bits.join(" ") || "Saved locally in Recall.";
}

function buildLinkTldr(text: string, entities: ExtractedEntities): string[] {
  if (entities.urls.length === 0) return [];
  const bullets: string[] = [];
  const withoutUrl = text.replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
  if (withoutUrl.length > 12) {
    bullets.push(withoutUrl.length > 90 ? `${withoutUrl.slice(0, 87).trim()}…` : withoutUrl);
  }
  try {
    const parsed = new URL(entities.urls[0]);
    const host = parsed.hostname.replace(/^www\./, "");
    const pathPart = parsed.pathname && parsed.pathname !== "/"
      ? parsed.pathname.split("/").filter(Boolean).slice(-1)[0].replace(/[-_]+/g, " ")
      : "";
    bullets.push(pathPart ? `From ${host} — ${pathPart}` : `Direct link to ${host}`);
  } catch {
    // ignore
  }
  return bullets.slice(0, 2);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function expandToken(token: string): Set<string> {
  const expanded = new Set<string>([token]);
  for (const group of SYNONYM_GROUPS) {
    if (group.some((g) => g === token || token.includes(g) || g.includes(token))) {
      for (const word of group) expanded.add(word);
    }
  }
  return expanded;
}

function findRelatedMemories(
  title: string,
  text: string,
  existing: LocalExtractInput["existingSummaries"]
): { relatedIds: string[]; threadLabel: string } {
  const newTokens = new Set(tokenize(`${title} ${text}`));
  if (newTokens.size === 0 || existing.length === 0) {
    return { relatedIds: [], threadLabel: "" };
  }

  const scored: Array<{ id: string; score: number; shared: string[]; threadLabel?: string }> = [];
  for (const item of existing) {
    const itemTokens = tokenize(`${item.title} ${item.summary} ${item.threadLabel || ""}`);
    const shared: string[] = [];
    for (const tk of newTokens) {
      if (itemTokens.includes(tk)) shared.push(tk);
    }
    if (shared.length >= 2 || (shared.length === 1 && shared[0].length >= 5 && item.threadLabel)) {
      scored.push({
        id: item.id,
        score: shared.length,
        shared,
        threadLabel: item.threadLabel,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 2);
  if (top.length === 0) return { relatedIds: [], threadLabel: "" };

  const existingLabel = top.find((t) => t.threadLabel)?.threadLabel;
  const fallbackLabel = top[0].shared
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    relatedIds: top.map((t) => t.id),
    threadLabel: existingLabel || fallbackLabel,
  };
}

export function extractLocalMemory(input: LocalExtractInput): LocalExtractOutput {
  const combinedText = [input.text.trim(), input.transcript?.trim() || ""]
    .filter(Boolean)
    .join("\n");
  const parseSource = `${combinedText} ${input.file?.name || ""}`.trim();

  const phones = extractPhones(parseSource);
  const phoneDigitsSet = phones.map((p) => p.replace(/\D/g, ""));
  const rawCodes = extractCodes(parseSource);
  const codes = rawCodes.filter((code) => {
    if (!/^\d{4,8}$/.test(code)) return true;
    return !phoneDigitsSet.some((pd) => pd.includes(code));
  });

  const entities: ExtractedEntities = {
    phones,
    emails: extractEmails(parseSource),
    urls: extractUrls(combinedText),
    addresses: extractAddresses(combinedText),
    amounts: extractAmounts(parseSource),
    codes,
    dates: extractDates(combinedText),
  };

  const category = detectCategory(combinedText, entities, input.file?.name);
  const temp = detectTemporary(parseSource, category);
  const title = buildCleanTitle(combinedText, category, entities, input.file?.name, input.file?.kind);
  const summary = buildSummary(combinedText, entities, input.file?.kind, input.file?.name);
  const linkTldr = buildLinkTldr(combinedText, entities);
  const { relatedIds, threadLabel } = findRelatedMemories(title, combinedText, input.existingSummaries);

  return {
    title,
    summary,
    transcript: input.transcript?.trim() || "",
    category,
    entities,
    linkTldr,
    isTemporary: temp.isTemporary,
    temporaryReason: temp.reason,
    relatedIds,
    threadLabel,
  };
}

function scoreMemoryForQuery(item: MemoryItem, query: string): number {
  const qLower = query.toLowerCase().trim();
  const qTokens = tokenize(query);
  const haystack = `${item.title} ${item.summary} ${item.category} ${item.rawText} ${item.transcript || ""} ${item.threadLabel || ""} ${item.highlightLabel || ""} ${item.entities.phones.join(" ")} ${item.entities.codes.join(" ")} ${item.entities.amounts.join(" ")} ${item.entities.addresses.join(" ")} ${item.entities.urls.join(" ")}`.toLowerCase();

  let score = 0;
  if (haystack.includes(qLower)) score += 12;

  for (const qt of qTokens) {
    const titleLower = item.title.toLowerCase();
    const catLower = item.category.toLowerCase();
    if (titleLower.includes(qt)) score += 7;
    if (catLower.includes(qt)) score += 4;
    if (haystack.includes(qt)) score += 4;
    else {
      const expanded = expandToken(qt);
      for (const syn of expanded) {
        if (syn !== qt && haystack.includes(syn)) {
          score += 2.2;
          break;
        }
      }
    }
  }
  return score;
}

function pickHighlightValue(item: MemoryItem, query: string): string {
  const q = query.toLowerCase();
  if (/password|wifi|wi-fi|code|otp|pin|pnr|confirmation/.test(q) && item.entities.codes[0]) {
    return item.entities.codes[0];
  }
  if (/how much|amount|total|cost|price|bill|paid|spend/.test(q) && item.entities.amounts[0]) {
    return item.entities.amounts[0];
  }
  if (/number|phone|call|whatsapp|contact|plumber/.test(q) && item.entities.phones[0]) {
    return item.entities.phones[0];
  }
  if (/where|address|location|hotel|street/.test(q) && item.entities.addresses[0]) {
    return item.entities.addresses[0];
  }
  if (/when|date|day|flight|departure|due|expire/.test(q) && item.entities.dates[0]) {
    return item.entities.dates[0].label || item.entities.dates[0].iso;
  }
  if (/link|url|article|site/.test(q) && item.entities.urls[0]) {
    return item.entities.urls[0];
  }
  return (
    item.highlightLabel ||
    item.entities.amounts[0] ||
    item.entities.codes[0] ||
    item.entities.phones[0] ||
    item.entities.dates[0]?.label ||
    item.entities.addresses[0] ||
    ""
  );
}

export function searchLocalMemories(query: string, memories: MemoryItem[]): LocalSearchOutput {
  const clean = query.trim();
  if (!clean || memories.length === 0) {
    return {
      directAnswer: memories.length === 0
        ? "You haven't saved any memories yet."
        : "Try asking about a bill, password, contact, trip, or date.",
      highlightValue: "",
      matchedIds: [],
      confidence: "low",
    };
  }

  const ranked = memories
    .map((item) => ({ item, score: scoreMemoryForQuery(item, clean) }))
    .filter((entry) => entry.score >= 2.2)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    return {
      directAnswer: `No saved memory matched "${clean}". Try a simpler word like a name, bill, or code.`,
      highlightValue: "",
      matchedIds: [],
      confidence: "low",
    };
  }

  const top = ranked[0].item;
  const highlightValue = pickHighlightValue(top, clean);
  const directAnswer = highlightValue
    ? `${top.title}: ${highlightValue}${top.summary ? ` — ${top.summary.slice(0, 110)}` : ""}`
    : `${top.title} — ${top.summary || top.category}`;

  return {
    directAnswer,
    highlightValue,
    matchedIds: ranked.slice(0, 6).map((r) => r.item.id),
    confidence: ranked[0].score >= 8 ? "high" : ranked[0].score >= 4 ? "medium" : "low",
  };
}

export function replyLocalHeyo(
  userText: string,
  memories: MemoryItem[],
  mode: HeyoMode,
  options: {
    mapProvider: MapProvider;
    currency: CurrencyCode;
    intlLocale: string;
  }
): LocalHeyoOutput {
  const q = userText.trim();
  const qLower = q.toLowerCase();

  // Mode: Web Search — instant clickable links + matching saved notes (no API key needed)
  if (mode === "search") {
    const encoded = encodeURIComponent(q);
    const sources: GroundedSource[] = [
      {
        title: `Search "${q.slice(0, 32)}" on Google`,
        url: `https://www.google.com/search?q=${encoded}`,
        kind: "web",
      },
      {
        title: "DuckDuckGo Search",
        url: `https://duckduckgo.com/?q=${encoded}`,
        kind: "web",
      },
      {
        title: "Wikipedia",
        url: `https://en.wikipedia.org/wiki/Special:Search?search=${encoded}`,
        kind: "web",
      },
    ];
    const matches = memories
      .map((m) => ({ m, s: scoreMemoryForQuery(m, q) }))
      .filter((x) => x.s >= 3)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);

    const lines = [
      `Recall is running in zero-key offline mode, so I lined up direct search links for "${q}".`,
    ];
    if (matches.length > 0) {
      lines.push(
        `\nAlso found in your saved memories:\n${matches.map((x) => `• ${x.m.title}`).join("\n")}`
      );
    }
    return {
      reply: lines.join("\n"),
      citedIds: matches.map((x) => x.m.id),
      sources,
    };
  }

  // Mode: Maps — instant clickable regional maps links + saved places (no API key needed)
  if (mode === "maps") {
    const mapName = getMapProviderName(options.mapProvider);
    const savedMatches = memories
      .filter((m) => m.entities.addresses.length > 0)
      .map((m) => ({ m, s: scoreMemoryForQuery(m, q) }))
      .sort((a, b) => b.s - a.s);

    const relevantPlaces = savedMatches.filter((x) => x.s >= 2.2).slice(0, 3);
    const queryAddress = relevantPlaces[0]?.m.entities.addresses[0] || q;
    const sources: GroundedSource[] = [
      {
        title: `Open "${queryAddress.slice(0, 34)}" in ${mapName}`,
        url: buildMapsUrl(queryAddress, options.mapProvider),
        kind: "place",
      },
      {
        title: "Open in OpenStreetMap",
        url: buildMapsUrl(queryAddress, "openstreetmap"),
        kind: "place",
      },
    ];

    const lines: string[] = [];
    if (relevantPlaces.length > 0) {
      lines.push(`Here are the matching saved places from your Recall stream:`);
      for (const p of relevantPlaces) {
        lines.push(`• ${p.m.title} — ${p.m.entities.addresses[0]}`);
      }
      lines.push(`\nTap below to open directions right in ${mapName}.`);
    } else {
      lines.push(`Tap the map link below to explore "${q}" directly in ${mapName} (no API key required).`);
    }

    return {
      reply: lines.join("\n"),
      citedIds: relevantPlaces.map((x) => x.m.id),
      sources,
    };
  }

  // Mode: My Memories — instant smart local Q&A over saved items
  if (memories.length === 0) {
    return {
      reply: "Your Recall stream is empty right now. Dump a note, link, or voice thought below and I'll help you find it instantly!",
      citedIds: [],
      sources: [],
    };
  }

  // Special aggregate: total bills / spending
  if (/\b(total|sum|all)\b.*\b(bill|bills|spend|spent|receipt|expense|cost)\b|\bhow much.*\b(total|all|spent)\b/.test(qLower)) {
    const bills = memories.filter((m) => m.category === "Bill/Receipt");
    const total = bills.reduce((sum, m) => {
      const amt = parsePrimaryAmount(m.entities.amounts);
      if (amt === null) return sum;
      const cur = detectCurrencyFromString(m.entities.amounts[0] || "$");
      return sum + convertCurrency(amt, cur, options.currency);
    }, 0);
    const formatted = formatMoney(total, options.currency, options.intlLocale);
    const breakdown = bills
      .map((b) => `• ${b.title}${b.entities.amounts[0] ? ` (${b.entities.amounts[0]})` : ""}`)
      .join("\n");
    return {
      reply: bills.length > 0
        ? `Your ${bills.length} saved bills total roughly **${formatted}**:\n${breakdown}`
        : "You don't have any saved bills or receipts yet.",
      citedIds: bills.map((b) => b.id),
      sources: [],
    };
  }

  // Special aggregate: upcoming / soon / schedule
  if (/\b(upcoming|soon|week|tomorrow|schedule|events|remind|checklist|trip|itinerary)\b/.test(qLower)) {
    const dated = memories.filter((m) => m.entities.dates.length > 0);
    if (dated.length > 0) {
      const list = dated
        .slice(0, 6)
        .map((m) => `• ${m.title} — ${m.entities.dates[0].label || m.entities.dates[0].iso}`)
        .join("\n");
      return {
        reply: `Here are your saved items with dates:\n${list}`,
        citedIds: dated.slice(0, 6).map((m) => m.id),
        sources: [],
      };
    }
  }

  // Special aggregate: temporary / expiring items
  if (/\b(temporary|temp|expire|expiring|auto[- ]archive|clean|clutter)\b/.test(qLower)) {
    const temps = memories.filter((m) => m.isTemporary);
    return {
      reply: temps.length > 0
        ? `You have ${temps.length} temporary item(s):\n${temps.map((t) => `• ${t.title}${t.temporaryReason ? ` (${t.temporaryReason})` : ""}`).join("\n")}`
        : "No temporary or expiring items are sitting in your stream right now.",
      citedIds: temps.map((t) => t.id),
      sources: [],
    };
  }

  // Default: semantic local match
  const search = searchLocalMemories(q, memories);
  if (search.matchedIds.length === 0) {
    return {
      reply: `I couldn't spot a saved memory matching "${q}". You currently have ${memories.length} saved items—try asking about a bill, Wi-Fi password, contact, trip, or upcoming date.`,
      citedIds: [],
      sources: [],
    };
  }

  const matchedItems = search.matchedIds
    .map((id) => memories.find((m) => m.id === id))
    .filter((m): m is MemoryItem => Boolean(m));

  const replyLines = [search.directAnswer];
  if (matchedItems.length > 1) {
    replyLines.push(
      `\nOther related memories:\n${matchedItems.slice(1, 4).map((m) => `• ${m.title}`).join("\n")}`
    );
  }
  return {
    reply: replyLines.join("\n"),
    citedIds: matchedItems.slice(0, 4).map((m) => m.id),
    sources: [],
  };
}
