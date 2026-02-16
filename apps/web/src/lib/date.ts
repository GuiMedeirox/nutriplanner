export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatDateBr(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function getPreviousDays(days: number): string[] {
  const result: string[] = [];
  const now = new Date();

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const current = new Date(now);
    current.setDate(now.getDate() - offset);
    result.push(toIsoDate(current));
  }

  return result;
}
