import Link from "next/link";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { CampaignStatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { campaignName, formatDate, formatNumber } from "@/components/format";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { ResultBar } from "@/components/result-bar";
import { cardClass, linkClass, panelTitleClass, secondaryButtonClass, tableHeadClass, titleClass } from "@/components/ui";
import type { CampaignSummary } from "@/server/campaigns/campaign-service";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { createCampaign } from "./actions";
import { CorpoOrdenavel, TabelaOrdenavel, ThOrdenavel } from "@/components/tabela-ordenavel";

export default function CampaignsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Campaigns />
    </Suspense>
  );
}

const newCampaign = (
  <ActionButton action={createCampaign} busy="Criando">
    Nova campanha
  </ActionButton>
);

async function Campaigns() {
  const { workspace } = await requireWorkspace();
  const services = getServices();
  const [campaigns, senders] = await Promise.all([
    services.campaigns.listCampaigns(workspace.id),
    services.senders.listSenders(workspace.id),
  ]);
  const ready = senders.length > 0;
  // What still needs action comes first; each group stays newest first.
  const sorted = [...campaigns.filter((c) => c.status !== "sent"), ...campaigns.filter((c) => c.status === "sent")];
  const last = campaigns
    .filter((c) => c.sentAt)
    .reduce<CampaignSummary | null>((a, b) => (a && a.sentAt! >= b.sentAt! ? a : b), null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={titleClass}>Campanhas</h1>
        {ready && campaigns.length > 0 && newCampaign}
      </div>
      {!ready && (
        <Notice tone="warning" title="Falta preparar o envio">
          <ol className="list-decimal pl-5 text-muted">
            <li>
              <Link href="/domains" className={linkClass}>Cadastre e verifique seu domínio</Link>.
            </li>
            <li>
              <Link href="/senders" className={linkClass}>Cadastre um remetente</Link> nesse domínio.
            </li>
          </ol>
        </Notice>
      )}
      {last && <LastCampaign campaign={last} />}
      {campaigns.length > 0 ? (
        <CampaignTable campaigns={sorted} />
      ) : (
        <EmptyState title="Nenhuma campanha ainda" text="Escreva a primeira e mande um teste para você.">
          {ready && newCampaign}
        </EmptyState>
      )}
    </div>
  );
}

function LastCampaign({ campaign }: { campaign: CampaignSummary }) {
  const { sent, failed } = campaign.deliveries;
  return (
    <section className={`${cardClass} flex flex-col gap-4 p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] text-faint">Última campanha · enviada em {formatDate(campaign.sentAt!)}</p>
          <h2 className={panelTitleClass}>{campaignName(campaign.name)}</h2>
        </div>
        <Link href={`/campaigns/${campaign.id}`} className={secondaryButtonClass}>
          Ver resultado
        </Link>
      </div>
      <div className="flex flex-col gap-6 sm:flex-row">
        <ResultBar value={sent} total={sent + failed} label="receberam" base="dos envios" />
        <ResultBar value={failed} total={sent + failed} label="não receberam" base="dos envios" />
      </div>
    </section>
  );
}

function CampaignTable({ campaigns }: { campaigns: CampaignSummary[] }) {
  return (
    <div className={`${cardClass} overflow-x-auto`}>
      <TabelaOrdenavel className="w-full text-left text-sm">
        <thead className={tableHeadClass}>
          <tr>
            <ThOrdenavel className="px-4 py-2 font-medium">Campanha</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 font-medium">Assunto</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 font-medium">Estado</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 text-right font-medium">Receberam</ThOrdenavel>
          </tr>
        </thead>
        <CorpoOrdenavel>
          {campaigns.map((c) => (
            <tr key={c.id} className="border-b last:border-0 hover:bg-raised">
              <td className="px-4 py-3">
                <Link
                  href={c.status === "draft" ? `/campaigns/${c.id}/edit` : `/campaigns/${c.id}`}
                  className="text-[15px]/[22px] font-medium hover:underline"
                >
                  {campaignName(c.name)}
                </Link>
              </td>
              <td className="px-4 py-3 text-muted">{c.subject || "Sem assunto"}</td>
              <td className="px-4 py-3">
                <CampaignStatusBadge status={c.status} />
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {c.status !== "draft" && formatNumber(c.deliveries.sent)}
              </td>
            </tr>
          ))}
        </CorpoOrdenavel>
      </TabelaOrdenavel>
    </div>
  );
}
