import { Pigeon } from "./pigeon";
import { cardClass, panelTitleClass } from "./ui";

export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={`${cardClass} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
      <Pigeon asleep className="h-20" />
      <h2 className={panelTitleClass}>{title}</h2>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {children}
    </div>
  );
}
