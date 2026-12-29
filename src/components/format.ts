// shortcut: one time zone for everybody; store it per workspace when there are customers elsewhere.
const TIME_ZONE = "America/Sao_Paulo";

export const formatNumber = (value: number) => value.toLocaleString("pt-BR");

export const formatDate = (date: Date) => date.toLocaleDateString("pt-BR", { timeZone: TIME_ZONE });

export const formatDateTime = (date: Date) =>
  date.toLocaleString("pt-BR", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" });

export const formatPeople = (count: number) => `${formatNumber(count)} ${count === 1 ? "pessoa" : "pessoas"}`;

/** Never rounds a partial result up to 100% or down to 0%. */
export function formatPercent(value: number, total: number): string {
  if (total === 0 || value === 0) return "0%";
  if (value >= total) return "100%";
  return `${Math.min(99, Math.max(1, Math.round((value / total) * 100)))}%`;
}

export const campaignName = (name: string) => name || "Campanha sem nome";
