import Link from "next/link";
import { Icon } from "./icon";

const STEPS = [
  { path: "edit", label: "Conteúdo" },
  { path: "audience", label: "Lista" },
  { path: "review", label: "Revisão" },
] as const;

export function Steps({ campaignId, current }: { campaignId: string; current: (typeof STEPS)[number]["path"] }) {
  const currentIndex = STEPS.findIndex((step) => step.path === current);
  return (
    <nav aria-label="Etapas da campanha">
      <ol className="flex flex-wrap gap-6 text-sm font-medium">
        {STEPS.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          const circle = done
            ? "bg-success text-canvas"
            : active
              ? "bg-primary text-on-primary"
              : "border border-control text-muted";
          return (
            <li key={step.path}>
              <Link
                href={`/campaigns/${campaignId}/${step.path}`}
                aria-current={active ? "step" : undefined}
                className={`flex items-center gap-2 rounded-lg ${active ? "text-ink" : "text-muted"}`}
              >
                <span className={`grid size-6 place-items-center rounded-full text-[13px] ${circle}`}>
                  {done ? <Icon name="check" className="size-3.5" /> : index + 1}
                </span>
                {step.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
