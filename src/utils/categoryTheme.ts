import {
  CalendarClock,
  KeyRound,
  Lightbulb,
  Link2,
  Receipt,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { MemoryCategory } from "../types";

export interface CategoryTheme {
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  // Text color for clean unboxed metadata labels
  text: string;
  // Soft tinted container for category icon emblem
  iconBg: string;
  // Active filter button styling
  activeTab: string;
  // Subtle tinted hairline border on card hover & crisp accent wash
  cardHoverBorder: string;
  cardAccentGradient: string;
}

export const CATEGORY_THEMES: Record<MemoryCategory, CategoryTheme> = {
  "Bill/Receipt": {
    label: "Bill/Receipt",
    shortLabel: "Bills",
    icon: Receipt,
    text: "text-[#047857] dark:text-[#34D399]",
    iconBg: "bg-[#ECFDF5] text-[#059669] dark:bg-[#0D281E] dark:text-[#34D399]",
    activeTab: "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#041F15]",
    cardHoverBorder: "hover:border-[#6EE7B7] dark:hover:border-[#059669]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#ECFDF5]/70 via-white to-white dark:from-[#0C2119]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
  Contact: {
    label: "Contact",
    shortLabel: "Contacts",
    icon: UserRound,
    text: "text-[#0369A1] dark:text-[#38BDF8]",
    iconBg: "bg-[#F0F9FF] text-[#0284C7] dark:bg-[#0B2233] dark:text-[#38BDF8]",
    activeTab: "bg-[#0284C7] text-white dark:bg-[#38BDF8] dark:text-[#061826]",
    cardHoverBorder: "hover:border-[#7DD3FC] dark:hover:border-[#0284C7]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#F0F9FF]/75 via-white to-white dark:from-[#0B1E2E]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
  "Password/Code": {
    label: "Password/Code",
    shortLabel: "Codes",
    icon: KeyRound,
    text: "text-[#6D28D9] dark:text-[#C4B5FD]",
    iconBg: "bg-[#F5F3FF] text-[#7C3AED] dark:bg-[#1F1536] dark:text-[#A78BFA]",
    activeTab: "bg-[#7C3AED] text-white dark:bg-[#A78BFA] dark:text-[#160D29]",
    cardHoverBorder: "hover:border-[#C4B5FD] dark:hover:border-[#7C3AED]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#F5F3FF]/75 via-white to-white dark:from-[#1B1330]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
  Link: {
    label: "Link",
    shortLabel: "Links",
    icon: Link2,
    text: "text-[#BE123C] dark:text-[#FB7185]",
    iconBg: "bg-[#FFF1F2] text-[#E11D48] dark:bg-[#2E131B] dark:text-[#FB7185]",
    activeTab: "bg-[#E11D48] text-white dark:bg-[#FB7185] dark:text-[#2A0B12]",
    cardHoverBorder: "hover:border-[#FDA4AF] dark:hover:border-[#E11D48]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#FFF1F2]/75 via-white to-white dark:from-[#261118]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
  "Event/Reminder": {
    label: "Event/Reminder",
    shortLabel: "Events",
    icon: CalendarClock,
    text: "text-[#B45309] dark:text-[#FBBF24]",
    iconBg: "bg-[#FFFBEB] text-[#D97706] dark:bg-[#2B1D0A] dark:text-[#FBBF24]",
    activeTab: "bg-[#D97706] text-white dark:bg-[#FBBF24] dark:text-[#241704]",
    cardHoverBorder: "hover:border-[#FCD34D] dark:hover:border-[#D97706]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#FFFBEB]/80 via-white to-white dark:from-[#241A0C]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
  Idea: {
    label: "Idea",
    shortLabel: "Ideas",
    icon: Lightbulb,
    text: "text-[#4338CA] dark:text-[#A5B4FC]",
    iconBg: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#171B38] dark:text-[#818CF8]",
    activeTab: "bg-[#4F46E5] text-white dark:bg-[#818CF8] dark:text-[#0E1029]",
    cardHoverBorder: "hover:border-[#A5B4FC] dark:hover:border-[#4F46E5]",
    cardAccentGradient:
      "bg-gradient-to-br from-[#EEF2FF]/75 via-white to-white dark:from-[#161933]/65 dark:via-[#12161D] dark:to-[#12161D]",
  },
};

export function parsePrimaryAmount(amounts: string[]): number | null {
  if (!amounts || amounts.length === 0) return null;
  const cleaned = amounts[0].replace(/[^0-9.,-]/g, "").replace(/,/g, "");
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
