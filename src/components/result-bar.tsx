import { formatNumber, formatPercent } from "./format";

/** A number with its meaning: how many, and a percentage of what. */
export function ResultBar({ value, total, label, base }: { value: number; total: number; label: string; base: string }) {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-sm">
          <span className="text-[26px]/[32px] font-semibold tabular-nums">{formatNumber(value)}</span> {label}
        </span>
        <span className="text-[13px]/[18px] text-muted">
          {formatPercent(value, total)} {base}
        </span>
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-raised">
        <div className="h-full rounded-full bg-chart" style={{ width: total ? `${(value / total) * 100}%` : 0 }} />
      </div>
    </div>
  );
}
