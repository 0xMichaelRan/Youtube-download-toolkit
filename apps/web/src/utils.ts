export function formatRelativeTime(timestamp: string): string {
  const value = new Date(timestamp).getTime();
  if (Number.isNaN(value)) {
    return "Unknown";
  }

  const diffMs = value - Date.now();
  const isFuture = diffMs > 0;
  const diffMinutes = Math.round(Math.abs(diffMs) / 60000);

  if (diffMinutes < 1) {
    return "just now";
  }

  const format = (amount: number, unit: "min" | "hr" | "day" | "mo" | "yr") =>
    `${isFuture ? "in " : ""}${amount}${unit}${isFuture ? "" : " ago"}`;

  if (diffMinutes < 60) {
    return format(diffMinutes, "min");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return format(diffHours, "hr");
  }

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) {
    return format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (diffMonths < 12) {
    return format(diffMonths, "mo");
  }

  const diffYears = Math.round(diffDays / 365);
  return format(diffYears, "yr");
}

export function toPlaylistUrl(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    const listId = url.searchParams.get("list");
    if (listId) {
      return `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`;
    }
  } catch {
    return sourceUrl;
  }

  return sourceUrl;
}

export function isUndownloadableError(message: string | null): boolean {
  return Boolean(message?.startsWith("UNDOWNLOADABLE: "));
}
