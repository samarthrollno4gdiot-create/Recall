import type { MemoryItem } from "../types";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();
const daysFromTodayIso = (days: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const formatShort = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

const flightIso = daysFromTodayIso(4);
const hotelIso = daysFromTodayIso(5);
const billDueIso = daysFromTodayIso(9);

export const DEMO_MEMORIES: MemoryItem[] = [
  {
    id: "demo-flight-tokyo",
    title: "ANA Flight NH7 to Tokyo",
    summary: `SFO to Haneda departing ${formatShort(flightIso)} at 11:25 AM. Confirmation K9M4PX, Seat 21A (window).`,
    rawText: `ANA Confirmation: K9M4PX\nFlight NH7 — San Francisco (SFO) to Tokyo Haneda (HND)\nDeparts ${formatShort(flightIso)} at 11:25 AM · Terminal I\nSeat: 21A (Window)\nCheck-in opens 24h prior.`,
    category: "Event/Reminder",
    createdAt: hoursAgo(2),
    highlightLabel: "K9M4PX",
    entities: {
      phones: [],
      emails: [],
      urls: [],
      addresses: ["San Francisco International Airport Terminal I"],
      amounts: [],
      codes: ["K9M4PX", "Seat 21A"],
      dates: [
        {
          iso: flightIso,
          label: `Flight NH7 · ${formatShort(flightIso)}, 11:25 AM`,
          isUpcoming: true,
        },
      ],
    },
    linkTldr: [],
    isTemporary: false,
    autoArchiveAt: null,
    pinned: true,
    relatedIds: ["demo-hotel-shinjuku"],
    threadLabel: "Tokyo Trip",
  },
  {
    id: "demo-hotel-shinjuku",
    title: "Hotel Gracery Shinjuku Check-in",
    summary: `Tokyo stay checking in ${formatShort(hotelIso)} at 3:00 PM. Booking pin 4820, 4 nights in Kabukicho.`,
    rawText: `Hotel Gracery Shinjuku\n1-19-1 Kabukicho, Shinjuku-ku, Tokyo 160-8466\nCheck-in: ${formatShort(hotelIso)}, 3:00 PM (4 nights)\nBooking ref: 4820`,
    category: "Event/Reminder",
    createdAt: hoursAgo(5),
    highlightLabel: "Pin 4820",
    entities: {
      phones: [],
      emails: [],
      urls: [],
      addresses: ["1-19-1 Kabukicho, Shinjuku-ku, Tokyo 160-8466"],
      amounts: [],
      codes: ["4820"],
      dates: [
        {
          iso: hotelIso,
          label: `Check-in ${formatShort(hotelIso)}, 3:00 PM`,
          isUpcoming: true,
        },
      ],
    },
    linkTldr: [],
    isTemporary: false,
    autoArchiveAt: null,
    relatedIds: ["demo-flight-tokyo"],
    threadLabel: "Tokyo Trip",
  },
  {
    id: "demo-receipt-osteria",
    title: "Osteria Marigold Dinner Receipt",
    summary: "Table 14 for 2 guests totaling $73.87 (Burrata & Fig, Cacio e Pepe, Roast Half Chicken). Tax $5.87.",
    rawText:
      "OSTERIA MARIGOLD\n418 Valencia St, San Francisco, CA 94103\n(415) 555-0123\nTable 14 · Guests 2 · Server: Eliza\n1x Burrata & Fig 16.00\n1x Cacio e Pepe 24.00\n1x Roast Half Chicken 28.00\nSubtotal 68.00 · Tax 5.87 · Total $73.87",
    category: "Bill/Receipt",
    createdAt: hoursAgo(18),
    highlightLabel: "$73.87",
    entities: {
      phones: ["(415) 555-0123"],
      emails: [],
      urls: [],
      addresses: ["418 Valencia St, San Francisco, CA 94103"],
      amounts: ["$73.87", "$68.00", "$5.87"],
      codes: [],
      dates: [],
    },
    linkTldr: [],
    isTemporary: false,
    autoArchiveAt: null,
    relatedIds: [],
    attachment: {
      kind: "image",
      name: "osteria-marigold-receipt.jpg",
      mimeType: "image/jpeg",
      url: "/src/assets/images/demo_restaurant_receipt_1798286207178.jpg",
    },
  },
  {
    id: "demo-wifi-guest",
    title: "Apartment Guest Wi-Fi",
    summary: "Network Cedar_Guest_5G with temporary password maple-harbor-84 for weekend visitors.",
    rawText: "Wi-Fi Network: Cedar_Guest_5G\nPassword: maple-harbor-84\nShare with guests visiting this weekend.",
    category: "Password/Code",
    createdAt: hoursAgo(26),
    highlightLabel: "maple-harbor-84",
    entities: {
      phones: [],
      emails: [],
      urls: [],
      addresses: [],
      amounts: [],
      codes: ["maple-harbor-84", "Cedar_Guest_5G"],
      dates: [],
    },
    linkTldr: [],
    isTemporary: true,
    temporaryReason: "Temporary guest Wi-Fi password",
    autoArchiveAt: null,
    relatedIds: [],
  },
  {
    id: "demo-electricity-bill",
    title: "PG&E Electricity Bill",
    summary: `Monthly electric & gas statement for $142.30, autopay scheduled for ${formatShort(billDueIso)}.`,
    rawText: `PG&E Statement Summary\nAmount due: $142.30\nDue date: ${formatShort(billDueIso)}\nUsage: 482 kWh (12% lower than last month)`,
    category: "Bill/Receipt",
    createdAt: hoursAgo(52),
    highlightLabel: "$142.30",
    entities: {
      phones: [],
      emails: [],
      urls: [],
      addresses: [],
      amounts: ["$142.30"],
      codes: [],
      dates: [
        {
          iso: billDueIso,
          label: `Due ${formatShort(billDueIso)}`,
          isUpcoming: true,
        },
      ],
    },
    linkTldr: [],
    isTemporary: false,
    autoArchiveAt: null,
    relatedIds: [],
  },
  {
    id: "demo-plumber-contact",
    title: "Marco Delgado — Plumber",
    summary: "Bayview Plumbing. Replaced kitchen sink trap & shutoff valve ($185). Reliable for emergency leaks.",
    rawText:
      "Marco Delgado — Bayview Plumbing\nPhone: (415) 555-0194\nFixed kitchen sink trap & shutoff valve, charged $185. Said to call before doing the annual water heater flush.",
    category: "Contact",
    createdAt: hoursAgo(120),
    highlightLabel: "(415) 555-0194",
    entities: {
      phones: ["(415) 555-0194"],
      emails: [],
      urls: [],
      addresses: [],
      amounts: ["$185"],
      codes: [],
      dates: [],
    },
    linkTldr: [],
    isTemporary: false,
    autoArchiveAt: null,
    relatedIds: [],
  },
  {
    id: "demo-article-link",
    title: "Notes on Doing Fewer Things Well",
    summary: "Saved essay on slow productivity, seasonal pacing, and protecting deep uninterrupted focus.",
    rawText: "https://calnewport.com/slow-productivity/\nGreat read on reducing concurrent obligations and focusing on quality over frantic busyness.",
    category: "Link",
    createdAt: hoursAgo(168),
    entities: {
      phones: [],
      emails: [],
      urls: ["https://calnewport.com/slow-productivity/"],
      addresses: [],
      amounts: [],
      codes: [],
      dates: [],
    },
    linkTldr: [
      "Cap active projects at two or three at a time to stop constant context-switching.",
      "Build natural seasonal cycles between intense output and deliberate recovery weeks.",
    ],
    isTemporary: false,
    autoArchiveAt: null,
    relatedIds: [],
    attachment: {
      kind: "image",
      name: "slow-productivity-cover.jpg",
      mimeType: "image/jpeg",
      url: "/src/assets/images/demo_article_cover_1798286206406.jpg",
    },
  },
];
