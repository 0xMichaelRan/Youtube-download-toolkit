export function formatRelativeTime(timestamp: string): string {
  const value = new Date(timestamp).getTime();
  if (Number.isNaN(value)) {
    return "Unknown";
  }

  const diffMs = value - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(diffMinutes, "minute");
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) {
    return formatter.format(diffHours, "hour");
  }

  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) {
    return formatter.format(diffDays, "day");
  }

  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) {
    return formatter.format(diffMonths, "month");
  }

  const diffYears = Math.round(diffDays / 365);
  return formatter.format(diffYears, "year");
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
