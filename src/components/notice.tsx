import { Icon } from "./icon";

const TONES = {
  success: { icon: "check", text: "text-success", border: "border-l-success" },
  warning: { icon: "warning", text: "text-warning", border: "border-l-warning" },
  danger: { icon: "error", text: "text-danger", border: "border-l-danger" },
} as const;

export function Notice({ tone, title, children }: { tone: keyof typeof TONES; title: string; children?: React.ReactNode }) {
  const { icon, text, border } = TONES[tone];
  return (
    <div className={`flex gap-3 rounded-xl border border-l-4 bg-panel p-4 text-sm ${border}`}>
      <Icon name={icon} className={`mt-0.5 ${text}`} />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  );
}
