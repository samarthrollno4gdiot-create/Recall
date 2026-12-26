import "dotenv/config";
import compression from "compression";
import express, { type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = "gemini-helium";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
  "audio/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "text/plain",
  "text/markdown",
]);

const MAX_DECODED_FILE_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_TEXT_CHARS = 24000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function normalizeMimeType(raw: string): string {
  const base = (raw || "").split(";")[0].trim().toLowerCase();
  if (base === "audio/x-m4a") return "audio/mp4";
  if (base === "audio/m4a") return "audio/mp4";
  return base;
}

function stripBase64Prefix(input: string): string {
  const commaIdx = input.indexOf(",");
  if (input.startsWith("data:") && commaIdx !== -1) {
    return input.slice(commaIdx + 1);
  }
  return input;
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === "MISSING_API_KEY") {
    return {
      status: 503,
      message: "Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|invalid api key/i.test(msg)) {
    return {
      status: 400,
      message: "Your Gemini API key looks invalid. Please check it in Settings > Secrets.",
    };
  }
  if (/PERMISSION_DENIED|403/i.test(msg)) {
    return {
      status: 403,
      message: "Permission denied by the Gemini API. Please verify your API key in Settings > Secrets.",
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {
      status: 429,
      message: "Gemini API rate limit reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 502,
    message: msg.length > 200 ? "Failed to process with Gemini. Please try again." : msg,
  };
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = /503|502|500|overloaded|timeout|UNAVAILABLE/i.test(msg);
      if (!retryable || i === attempts - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastErr;
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

interface ExistingSummary {
  id: string;
  title: string;
  category: string;
  summary: string;
  threadLabel?: string;
}

interface CompactMemory {
  id: string;
  title: string;
  summary: string;
  rawText: string;
  transcript?: string;
  category: string;
  createdAt: string;
  entities: {
    phones?: string[];
    emails?: string[];
    urls?: string[];
    addresses?: string[];
    amounts?: string[];
    codes?: string[];
    dates?: Array<{ iso: string; label: string }>;
  };
  linkTldr?: string[];
  isTemporary?: boolean;
  threadLabel?: string;
}

function buildApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(compression());

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Multimodal Extraction Endpoint (Text, Screenshot/Image, PDF, Audio Blob)
  app.post(
    "/api/memories/extract",
    express.json({ limit: "18mb" }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as {
          text?: unknown;
          file?: { name?: unknown; mimeType?: unknown; data?: unknown };
          existingSummaries?: unknown;
          locale?: { country?: unknown; languageName?: unknown; currency?: unknown };
        };

        const localeCountry =
          typeof body.locale?.country === "string" ? body.locale.country.slice(0, 40) : "United States";
        const localeLanguage =
          typeof body.locale?.languageName === "string" ? body.locale.languageName.slice(0, 40) : "English";
        const localeCurrency =
          typeof body.locale?.currency === "string" ? body.locale.currency.slice(0, 10) : "USD";

        const rawText =
          typeof body.text === "string" ? body.text.trim().slice(0, MAX_TEXT_CHARS) : "";
        const fileObj = body.file;

        if (!rawText && !fileObj) {
          res.status(400).json({ error: "Please enter text or attach a file/audio recording." });
          return;
        }

        const existingSummaries: ExistingSummary[] = Array.isArray(body.existingSummaries)
          ? body.existingSummaries
              .slice(0, 40)
              .filter(
                (item): item is ExistingSummary =>
                  Boolean(item) &&
                  typeof item === "object" &&
                  typeof (item as ExistingSummary).id === "string" &&
                  typeof (item as ExistingSummary).title === "string"
              )
              .map((item) => ({
                id: item.id,
                title: item.title.slice(0, 120),
                category: typeof item.category === "string" ? item.category.slice(0, 40) : "Idea",
                summary: typeof item.summary === "string" ? item.summary.slice(0, 240) : "",
                threadLabel:
                  typeof item.threadLabel === "string" ? item.threadLabel.slice(0, 60) : undefined,
              }))
          : [];

        const inputBlocks: Array<
          | { type: "text"; text: string }
          | { type: "image"; mime_type: string; data: string }
          | { type: "audio"; mime_type: string; data: string }
          | { type: "document"; mime_type: string; data: string }
        > = [];

        let fileName = "";
        let isAudio = false;
        if (fileObj) {
          if (
            typeof fileObj.mimeType !== "string" ||
            typeof fileObj.data !== "string" ||
            !fileObj.data.trim()
          ) {
            res.status(400).json({ error: "Invalid attachment payload." });
            return;
          }
          const mimeType = normalizeMimeType(fileObj.mimeType);
          if (!ALLOWED_MIME_TYPES.has(mimeType)) {
            res.status(400).json({
              error: `Unsupported file type (${mimeType || "unknown"}). Use images, PDFs, audio, or plain text.`,
            });
            return;
          }

          const cleanData = stripBase64Prefix(fileObj.data.trim());
          const approxBytes = Math.floor((cleanData.length * 3) / 4);
          if (approxBytes > MAX_DECODED_FILE_BYTES) {
            res.status(413).json({ error: "Attachment exceeds the 12 MB limit." });
            return;
          }

          fileName = typeof fileObj.name === "string" ? fileObj.name.slice(0, 120) : "attachment";

          if (mimeType.startsWith("image/")) {
            inputBlocks.push({ type: "image", mime_type: mimeType, data: cleanData });
          } else if (mimeType.startsWith("audio/")) {
            isAudio = true;
            inputBlocks.push({ type: "audio", mime_type: mimeType, data: cleanData });
          } else if (mimeType === "application/pdf") {
            inputBlocks.push({ type: "document", mime_type: "application/pdf", data: cleanData });
          } else {
            // Plain text / markdown attachment decoded cleanly
            const decodedText = Buffer.from(cleanData, "base64")
              .toString("utf8")
              .slice(0, MAX_TEXT_CHARS);
            inputBlocks.push({
              type: "text",
              text: `Attached text file (${fileName}):\n${decodedText}`,
            });
          }
        }

        const todayIso = new Date().toISOString().slice(0, 10);
        const contextText = [
          `Current date: ${todayIso}.`,
          fileName ? `Attachment filename: ${fileName}` : "",
          isAudio
            ? "This input includes a voice recording. Transcribe it faithfully verbatim into `transcript` first, then extract title, summary, category, and entities from what was spoken."
            : "",
          rawText ? `User note / pasted content:\n${rawText}` : "Extract all key information from the attached media.",
          existingSummaries.length > 0
            ? `Existing saved memories (for Memory Merge / relatedIds matching):\n${JSON.stringify(existingSummaries)}`
            : "No existing saved memories yet.",
        ]
          .filter(Boolean)
          .join("\n\n");

        inputBlocks.push({ type: "text", text: contextText });

        const ai = getGeminiClient();
        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: MODEL,
            input: inputBlocks,
            system_instruction: `You are the silent background structuring engine for Recall, a zero-folder personal brain dump.
User region context: Country = ${localeCountry}, Preferred language = ${localeLanguage}, Preferred currency = ${localeCurrency}.
Write title, summary, linkTldr, temporaryReason, and threadLabel in ${localeLanguage}. Keep exact proper nouns, URLs, codes, phone numbers, and original currency figures intact verbatim.
Analyze the user's input (text, screenshot, receipt photo, PDF, link, or voice note) and return strictly valid JSON matching the schema.
Rules:
- title: Crisp, natural 1-line title (3 to 8 words, no quotes, no markdown).
- summary: Clear 1-sentence human summary containing key facts (merchant, total, person, date, password, or main takeaway).
- transcript: For audio input, provide the full accurate verbatim transcript. Otherwise "".
- category: Pick the single best fit from: "Bill/Receipt", "Contact", "Link", "Password/Code", "Idea", "Event/Reminder".
- entities:
  - phones: phone numbers cleanly formatted as found.
  - emails: email addresses found.
  - urls: full http/https URLs found (add https:// if a bare domain like example.com/article is clearly a URL).
  - addresses: physical street addresses or named venues with locations.
  - amounts: monetary totals or prices with currency symbol (e.g., "$73.87").
  - codes: Wi-Fi passwords, OTPs, confirmation numbers, booking PINs, license plates, parking spots, seat numbers.
  - dates: ISO date strings (YYYY-MM-DD) when known (infer current/next year accurately relative to current date ${todayIso}) plus short human label (e.g., "Due Jan 4, 2027" or "Flight Dec 30 at 11:25 AM"). Set isUpcoming true if date >= ${todayIso} and within 90 days.
- linkTldr: If a URL is present, provide exactly 2 concise plain-English bullet strings (no leading bullet chars) summarizing the linked article/page based on the pasted text, filename, or URL topic. Return [] if no URL is present or if the URL is completely opaque with zero context.
- isTemporary: true ONLY for ephemeral items like OTPs, temporary parking spots, guest Wi-Fi passwords, door codes, gate numbers, or single-use boarding passes.
- temporaryReason: short plain reason when isTemporary is true (e.g., "Guest Wi-Fi credentials", "Single-use boarding pass"), else "".
- relatedIds: IDs from existing saved memories that clearly share the same trip, city, vendor, household topic, project, or event. Empty array [] if none strongly match. Never force unrelated links.
- threadLabel: If relatedIds is non-empty, give a crisp 2-3 word label (e.g., "Tokyo Trip", "Kitchen Repair", "Downtown Dinner"). Else "".`,
            generation_config: { thinking_level: "low" },
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  summary: { type: "string" },
                  transcript: { type: "string" },
                  category: {
                    type: "string",
                    enum: [
                      "Bill/Receipt",
                      "Contact",
                      "Link",
                      "Password/Code",
                      "Idea",
                      "Event/Reminder",
                    ],
                  },
                  entities: {
                    type: "object",
                    properties: {
                      phones: { type: "array", items: { type: "string" } },
                      emails: { type: "array", items: { type: "string" } },
                      urls: { type: "array", items: { type: "string" } },
                      addresses: { type: "array", items: { type: "string" } },
                      amounts: { type: "array", items: { type: "string" } },
                      codes: { type: "array", items: { type: "string" } },
                      dates: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            iso: { type: "string" },
                            label: { type: "string" },
                            isUpcoming: { type: "boolean" },
                          },
                          required: ["iso", "label"],
                        },
                      },
                    },
                    required: [
                      "phones",
                      "emails",
                      "urls",
                      "addresses",
                      "amounts",
                      "codes",
                      "dates",
                    ],
                  },
                  linkTldr: { type: "array", items: { type: "string" } },
                  isTemporary: { type: "boolean" },
                  temporaryReason: { type: "string" },
                  relatedIds: { type: "array", items: { type: "string" } },
                  threadLabel: { type: "string" },
                },
                required: [
                  "title",
                  "summary",
                  "transcript",
                  "category",
                  "entities",
                  "linkTldr",
                  "isTemporary",
                  "temporaryReason",
                  "relatedIds",
                  "threadLabel",
                ],
              },
            },
          })
        );

        const parsed = safeJsonParse<Record<string, unknown> | null>(
          interaction.output_text,
          null
        );

        if (!parsed || typeof parsed.title !== "string") {
          res.status(502).json({
            error: "Gemini returned an unexpected extraction format. Please try again.",
          });
          return;
        }

        // Only allow relatedIds that genuinely exist in existingSummaries
        const allowedIds = new Set(existingSummaries.map((s) => s.id));
        const relatedIds = Array.isArray(parsed.relatedIds)
          ? parsed.relatedIds.filter((id): id is string => typeof id === "string" && allowedIds.has(id))
          : [];

        res.json({
          ...parsed,
          relatedIds,
          threadLabel: relatedIds.length > 0 && typeof parsed.threadLabel === "string" ? parsed.threadLabel : "",
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );

  // Natural Language Search & Direct Q&A Endpoint
  app.post(
    "/api/memories/search",
    express.json({ limit: "1mb" }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as {
          query?: unknown;
          memories?: unknown;
          locale?: { country?: unknown; languageName?: unknown; currency?: unknown };
        };

        const localeCountry =
          typeof body.locale?.country === "string" ? body.locale.country.slice(0, 40) : "United States";
        const localeLanguage =
          typeof body.locale?.languageName === "string" ? body.locale.languageName.slice(0, 40) : "English";
        const localeCurrency =
          typeof body.locale?.currency === "string" ? body.locale.currency.slice(0, 10) : "USD";

        const query = typeof body.query === "string" ? body.query.trim().slice(0, 500) : "";
        if (!query) {
          res.status(400).json({ error: "Search query is required." });
          return;
        }

        const memories: CompactMemory[] = Array.isArray(body.memories)
          ? body.memories.slice(0, 100)
          : [];

        if (memories.length === 0) {
          res.json({
            directAnswer: "You haven't saved any memories yet.",
            highlightValue: "",
            matchedIds: [],
            confidence: "low",
          });
          return;
        }

        const todayIso = new Date().toISOString().slice(0, 10);
        const ai = getGeminiClient();

        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: MODEL,
            input: `Current date: ${todayIso}\nUser question: "${query}"\n\nSaved memories:\n${JSON.stringify(memories)}`,
            system_instruction: `You are Recall's instant semantic search and answer engine.
User region: Country = ${localeCountry}, Reply language = ${localeLanguage}, Preferred currency = ${localeCurrency}.
Respond in ${localeLanguage}. Given a user's plain-English (or native language) question and their saved memories, find the exact relevant card(s) and give the shortest, clearest direct answer.
Rules:
- directAnswer: A single crisp plain-English answer grounded strictly in the saved memories. If nothing matches, honestly say "No matching memory found for that."
- highlightValue: The exact key value to copy or spot at a glance (e.g., "$142.30", "(415) 555-0194", "maple-harbor-84", "K9M4PX"), or "" if none.
- matchedIds: Ranked array of matching memory IDs (most relevant first). Only include genuinely relevant IDs.
- confidence: "high", "medium", or "low".`,
            generation_config: { thinking_level: "low" },
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  directAnswer: { type: "string" },
                  highlightValue: { type: "string" },
                  matchedIds: { type: "array", items: { type: "string" } },
                  confidence: { type: "string", enum: ["high", "medium", "low"] },
                },
                required: ["directAnswer", "highlightValue", "matchedIds", "confidence"],
              },
            },
          })
        );

        const parsed = safeJsonParse<{
          directAnswer: string;
          highlightValue: string;
          matchedIds: string[];
          confidence: "high" | "medium" | "low";
        } | null>(interaction.output_text, null);

        if (!parsed) {
          res.status(502).json({ error: "Could not interpret search results. Please try again." });
          return;
        }

        const validIds = new Set(memories.map((m) => m.id));
        res.json({
          directAnswer: parsed.directAnswer || "",
          highlightValue: parsed.highlightValue || "",
          matchedIds: Array.isArray(parsed.matchedIds)
            ? parsed.matchedIds.filter((id) => validIds.has(id))
            : [],
          confidence: parsed.confidence || "medium",
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );

  // "heyo" Memory-Aware Chatbot Endpoint (Memories, Google Search, Google Maps)
  app.post(
    "/api/heyo/chat",
    express.json({ limit: "1mb" }),
    async (req: Request, res: Response) => {
      try {
        const body = req.body as {
          messages?: Array<{ role?: unknown; content?: unknown }>;
          memories?: CompactMemory[];
          mode?: unknown;
          coords?: { latitude?: unknown; longitude?: unknown };
          locale?: { country?: unknown; languageName?: unknown; currency?: unknown };
        };

        const localeCountry =
          typeof body.locale?.country === "string" ? body.locale.country.slice(0, 40) : "United States";
        const localeLanguage =
          typeof body.locale?.languageName === "string" ? body.locale.languageName.slice(0, 40) : "English";
        const localeCurrency =
          typeof body.locale?.currency === "string" ? body.locale.currency.slice(0, 10) : "USD";

        const mode =
          body.mode === "search" || body.mode === "maps" ? body.mode : "memories";

        const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
        const cleanMessages = rawMessages
          .filter(
            (m): m is { role: "user" | "assistant"; content: string } =>
              Boolean(m) &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string" &&
              m.content.trim().length > 0
          )
          .map((m) => ({
            role: m.role,
            content: m.content.trim().slice(0, 2000),
          }));

        if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== "user") {
          res.status(400).json({ error: "Please send a message for heyo." });
          return;
        }

        const memories = Array.isArray(body.memories) ? body.memories.slice(0, 100) : [];
        const todayIso = new Date().toISOString().slice(0, 10);

        const conversationText = cleanMessages
          .map((m) => `${m.role === "user" ? "User" : "heyo"}: ${m.content}`)
          .join("\n\n");

        const ai = getGeminiClient();

        // Google Maps Grounding mode (no JSON response_format allowed with google_maps)
        if (mode === "maps") {
          const lat =
            typeof body.coords?.latitude === "number" && Number.isFinite(body.coords.latitude)
              ? body.coords.latitude
              : undefined;
          const lng =
            typeof body.coords?.longitude === "number" && Number.isFinite(body.coords.longitude)
              ? body.coords.longitude
              : undefined;

          const mapsTool =
            lat !== undefined && lng !== undefined
              ? { type: "google_maps" as const, latitude: lat, longitude: lng }
              : { type: "google_maps" as const };

          const interaction = await withRetry(() =>
            ai.interactions.create({
              model: MODEL,
              input: `Current date: ${todayIso}\n\nUser's saved places/notes for context:\n${JSON.stringify(
                memories.slice(0, 25).map((m) => ({
                  title: m.title,
                  summary: m.summary,
                  addresses: m.entities.addresses,
                  dates: m.entities.dates,
                }))
              )}\n\nConversation:\n${conversationText}`,
              system_instruction:
                `You are heyo, the helpful assistant inside Recall. User region: ${localeCountry}, Preferred currency: ${localeCurrency}. Respond in ${localeLanguage}. Use Google Maps data to answer questions about places, directions, nearby spots, and travel times clearly and concisely. Do not use markdown tables.`,
              tools: [mapsTool],
              store: false,
            })
          );

          const placesByUrl = new Map<
            string,
            { title?: string; url: string; kind: "place" | "web"; reviewSnippets?: string[] }
          >();

          for (const step of interaction.steps ?? []) {
            if (step.type === "google_maps_result") {
              for (const resItem of step.result ?? []) {
                for (const place of resItem.places ?? []) {
                  if (place.url) {
                    const snippets = Array.isArray(place.review_snippets)
                      ? place.review_snippets
                          .map((sn: unknown) =>
                            typeof sn === "string"
                              ? sn
                              : typeof (sn as { title?: string })?.title === "string"
                                ? (sn as { title: string }).title
                                : ""
                          )
                          .filter(Boolean)
                          .slice(0, 2)
                      : undefined;
                    placesByUrl.set(place.url, {
                      title: place.name,
                      url: place.url,
                      kind: "place",
                      reviewSnippets: snippets,
                    });
                  }
                }
              }
            } else if (step.type === "model_output") {
              for (const block of step.content ?? []) {
                if (block.type === "text") {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === "place_citation" && ann.url && !placesByUrl.has(ann.url)) {
                      const snippets = Array.isArray(ann.review_snippets)
                        ? ann.review_snippets
                            .map((sn: unknown) =>
                              typeof sn === "string"
                                ? sn
                                : typeof (sn as { title?: string })?.title === "string"
                                  ? (sn as { title: string }).title
                                  : ""
                            )
                            .filter(Boolean)
                            .slice(0, 2)
                        : undefined;
                      placesByUrl.set(ann.url, {
                        title: ann.name,
                        url: ann.url,
                        kind: "place",
                        reviewSnippets: snippets,
                      });
                    } else if (
                      ann.type === "url_citation" &&
                      ann.url &&
                      !placesByUrl.has(ann.url)
                    ) {
                      placesByUrl.set(ann.url, {
                        title: ann.title,
                        url: ann.url,
                        kind: "web",
                      });
                    }
                  }
                }
              }
            }
          }

          res.json({
            reply: (interaction.output_text || "I couldn't find Maps data for that right now.").trim(),
            citedIds: [],
            sources: Array.from(placesByUrl.values()).slice(0, 6),
          });
          return;
        }

        // Google Search Grounding mode (live web facts + clickable url_citation sources)
        if (mode === "search") {
          const interaction = await withRetry(() =>
            ai.interactions.create({
              model: MODEL,
              input: `Current date: ${todayIso}\n\nConversation:\n${conversationText}`,
              system_instruction:
                `You are heyo, the helpful assistant inside Recall. User region: ${localeCountry}, Preferred currency: ${localeCurrency}. Respond in ${localeLanguage}. Use Google Search grounding to answer with accurate, up-to-date facts clearly and concisely in plain prose.`,
              tools: [{ type: "google_search" }],
              store: false,
            })
          );

          const sourcesByUrl = new Map<string, { title?: string; url: string; kind: "web" }>();
          for (const step of interaction.steps ?? []) {
            if (step.type === "model_output") {
              for (const block of step.content ?? []) {
                if (block.type === "text") {
                  for (const ann of block.annotations ?? []) {
                    if (ann.type === "url_citation" && ann.url && !sourcesByUrl.has(ann.url)) {
                      sourcesByUrl.set(ann.url, {
                        title: ann.title,
                        url: ann.url,
                        kind: "web",
                      });
                    }
                  }
                }
              }
            }
          }

          res.json({
            reply: (interaction.output_text || "No web results found for that question.").trim(),
            citedIds: [],
            sources: Array.from(sourcesByUrl.values()).slice(0, 6),
          });
          return;
        }

        // Default: Memories Q&A mode (structured JSON grounded strictly in saved memories)
        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: MODEL,
            input: `Current date: ${todayIso}\n\nUser's saved memories:\n${JSON.stringify(memories)}\n\nConversation so far:\n${conversationText}`,
            system_instruction: `You are heyo, the warm, sharp, ultra-concise personal memory assistant built into Recall.
User region: ${localeCountry}, Preferred language: ${localeLanguage}, Preferred currency: ${localeCurrency}. Reply in ${localeLanguage}.
Your job is to answer the user's questions using their saved memories (bills, receipts, Wi-Fi passwords, contacts, flights, hotels, links, ideas, voice notes).
Guidelines:
- Keep answers concise, natural, and directly helpful (no corporate filler, no markdown bloat).
- Quote exact figures, phone numbers, codes, dates, and confirmation numbers verbatim.
- When doing math (like summing bills), double-check the arithmetic.
- If a question cannot be answered from the saved memories, say so plainly and suggest switching to Google Search or Maps & Time if helpful.
- Never invent memories or facts that aren't present.
- Populate citedIds with the exact IDs of the memories you relied on (empty array if none).`,
            generation_config: { thinking_level: "low" },
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "object",
                properties: {
                  reply: { type: "string" },
                  citedIds: { type: "array", items: { type: "string" } },
                },
                required: ["reply", "citedIds"],
              },
            },
          })
        );

        const parsed = safeJsonParse<{ reply: string; citedIds: string[] } | null>(
          interaction.output_text,
          null
        );

        if (!parsed || typeof parsed.reply !== "string") {
          res.status(502).json({ error: "heyo couldn't form a reply right now. Please try again." });
          return;
        }

        const validIds = new Set(memories.map((m) => m.id));
        res.json({
          reply: parsed.reply.trim(),
          citedIds: Array.isArray(parsed.citedIds)
            ? parsed.citedIds.filter((id) => validIds.has(id))
            : [],
          sources: [],
        });
      } catch (err) {
        const mapped = mapGeminiError(err);
        res.status(mapped.status).json({ error: mapped.message });
      }
    }
  );

  return app;
}

async function start() {
  const app = buildApp();
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Recall server running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
