export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatDateShort(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("ko-KR");
}

export function getEventStatus(
  startDate?: string,
  endDate?: string
): "upcoming" | "active" | "ended" {
  const now = new Date();
  if (startDate && new Date(startDate) > now) return "upcoming";
  if (endDate && new Date(endDate) < now) return "ended";
  return "active";
}

export function getEventStatusLabel(status: "upcoming" | "active" | "ended") {
  const map = { upcoming: "예정", active: "진행중", ended: "종료" } as const;
  return map[status];
}
