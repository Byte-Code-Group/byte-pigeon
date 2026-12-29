export const inputClass =
  "w-full rounded-lg border border-control bg-panel px-3 py-2 text-sm font-normal text-ink placeholder:text-faint";

export const labelClass = "flex flex-col gap-1 text-sm font-medium text-ink";

export const hintClass = "text-[13px]/[18px] font-normal text-faint";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50";

/** One per area. */
export const buttonClass = `${button} bg-primary text-on-primary enabled:hover:bg-primary-hover [a]:hover:bg-primary-hover`;

export const secondaryButtonClass = `${button} border border-control text-ink enabled:hover:bg-raised [a]:hover:bg-raised`;

export const linkClass = "font-medium text-accent underline underline-offset-2";

export const titleClass = "text-[28px]/[34px] font-semibold";

export const panelTitleClass = "text-lg/6 font-semibold";

export const cardClass = "rounded-xl border bg-panel";

export const tableHeadClass = "border-b bg-raised text-[13px]/[18px] text-muted";
