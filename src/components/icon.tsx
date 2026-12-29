const PATHS = {
  campaigns: "M2 3h12v3H2zM3 6v7h10V6M6.5 8.5h3",
  contacts: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.4-2.6 2.3-4 5-4s4.6 1.4 5 4",
  settings: "M2 5h7M12 5h2M10.5 3.500v3M2 11h2M7 11h7M5.5 9.500v3",
  draft: "M2.5 3h11v10h-11zM2.5 6.500h11M6.5 6.500V13",
  clock: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 4.500V8l2.5 1.5",
  check: "M3 8.5 6.5 12 13 4.5",
  pause: "M5.5 3.500v9M10.5 3.500v9",
  warning: "M8 2.5 14.5 13.500h-13zM8 6.500v3.500M8 11.800v.2",
  error: "M4 4l8 8M12 4l-8 8",
};

export type IconName = keyof typeof PATHS;

/** Decorative: always goes with a word. */
export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`size-4 shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
