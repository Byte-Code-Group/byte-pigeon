import type { CampaignStatus } from "@/server/campaigns/campaign";
import { Icon, type IconName } from "./icon";

const TONES = { neutral: "text-muted", success: "text-success", warning: "text-warning" };

export function Badge({ icon, tone, children }: { icon: IconName; tone: keyof typeof TONES; children: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md bg-raised px-2 py-0.5 text-[13px]/[18px] font-medium whitespace-nowrap ${TONES[tone]}`}>
      <Icon name={icon} className="size-3.5" />
      {children}
    </span>
  );
}

const CAMPAIGN_STATUS = {
  draft: { icon: "draft", tone: "neutral", label: "Rascunho" },
  sending: { icon: "clock", tone: "neutral", label: "Enviando" },
  interrupted: { icon: "pause", tone: "warning", label: "Interrompida" },
  sent: { icon: "check", tone: "success", label: "Enviada" },
} as const;

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const { icon, tone, label } = CAMPAIGN_STATUS[status];
  return <Badge icon={icon} tone={tone}>{label}</Badge>;
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? <Badge icon="check" tone="success">Verificado</Badge> : <Badge icon="clock" tone="warning">Pendente</Badge>;
}
