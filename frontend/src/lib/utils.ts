import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCurrencyCompact(
  value: number | null | undefined,
): string {
  if (value === null || value === undefined) return "N/A";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000_000).toFixed(1)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "N/A";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function maskSSN(ssn: string | null | undefined): string {
  if (!ssn) return "N/A";
  const clean = ssn.replace(/\D/g, "");
  if (clean.length >= 4) {
    return `***-**-${clean.slice(-4)}`;
  }
  return "***-**-****";
}

export function getInitials(
  firstName: string,
  lastName?: string | null,
): string {
  let initials = firstName.charAt(0).toUpperCase();
  if (lastName) {
    initials += lastName.charAt(0).toUpperCase();
  }
  return initials;
}

// Chart Colors: Monochrome + Lime accent
export const CHART_COLORS = [
  "#2d2d2d", // near-black
  "#6b6b6b", // medium gray
  "#d2f55e", // lime (primary accent)
  "#a3a3a3", // light gray
  "#404040", // dark gray
  "#8b8b8b", // mid gray
  "#c5e84d", // darker lime
  "#525252", // charcoal
  "#d4d4d4", // silver
  "#3a3a3a", // dark
  "#b8e036", // olive-lime
  "#737373", // gray
];
