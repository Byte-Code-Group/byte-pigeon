import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { AutoRefresh } from "@/components/auto-refresh";
import { CampaignStatusBadge } from "@/components/badge";
import { EmailPreview } from "@/components/email-preview";
import { campaignName, formatDateTime, formatNumber, formatPeople } from "@/components/format";
import { Icon } from "@/components/icon";
import { InterruptButton } from "@/components/interrupt-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Pigeon } from "@/components/pigeon";
import { ResultBar } from "@/components/result-bar";
import { cardClass, hintClass, panelTitleClass, titleClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { interruptCampaign, sendCampaign } from "../actions";
import { loadCampaign } from "./load";

export default function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CampaignDetail params={params} />
    </Suspense>
  );
}

async function CampaignDetail({ params }: Pick<PageProps<"/campaigns/[id]">, "params">) {
  const { campaign, sender, audience, workspace } = await loadCampaign(params);
  const { id, status } = campaign;
  if (status === "draft") redirect(`/campaigns/${id}/edit`);

  const { campaigns } = getServices();
  const [{ deliveries }, failedEmails] = await Promise.all([
    campaigns.getCampaign(workspace.id, id),
    status === "sending" ? [] : campaigns.listFailedEmails(workspace.id, id),
  ]);
  const { sent, failed } = deliveries;
  const done = sent + failed;
  const total = Math.max(audience, done);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className={titleClass}>{campaignName(campaign.name)}</h1>
        <CampaignStatusBadge status={status} />
      </div>

      {/* Always mounted, so screen readers announce the end of the send once, not every number. */}
      <div role="status">
        {status === "sent" && sent > 0 && (
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <Pigeon className="h-16" />
              <span className="grid size-8 place-items-center rounded-full bg-success text-canvas">
                <Icon name="check" />
              </span>
            </div>
            <Notice tone="success" title={`Campanha enviada para ${formatPeople(sent)}`}>
              {campaign.sentAt && <p className="text-muted">Em {formatDateTime(campaign.sentAt)}.</p>}
            </Notice>
          </div>
        )}
        {status === "interrupted" && <Notice tone="warning" title="Envio interrompido">
          <p className="text-muted">
            Já receberam: {formatPeople(sent)}. Ao continuar, ninguém recebe duas vezes.
          </p>
        </Notice>}
      </div>

      {status === "interrupted" && (
        <ActionButton action={sendCampaign.bind(null, id)} busy="Enviando">Continuar envio</ActionButton>
      )}

      {status === "sending" && (
        <section className={`${cardClass} flex flex-col items-start gap-3 p-5`}>
          <AutoRefresh />
          <h2 className={panelTitleClass}>Enviando {campaignName(campaign.name)}</h2>
          <p className="text-sm text-muted">
            {formatNumber(done)} de {formatPeople(total)}
          </p>
          <progress
            aria-label="Progresso do envio"
            value={done}
            max={Math.max(total, 1)}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-raised [&::-moz-progress-bar]:bg-chart [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-chart"
          />
          <p className="text-sm text-muted">Você pode fechar esta tela. O envio continua.</p>
          <InterruptButton action={interruptCampaign.bind(null, id)} received={sent} remaining={total - done} />
        </section>
      )}

      {failedEmails.length > 0 && (
        <Notice tone="danger" title={`${formatPeople(failedEmails.length)} não ${failedEmails.length === 1 ? "recebeu" : "receberam"}`}>
          <p className="text-muted">O servidor de e-mail não aceitou o envio. Confira se os endereços estão certos.</p>
          <details>
            <summary className="cursor-pointer font-medium">Ver endereços</summary>
            <ul className="mt-2 max-h-60 overflow-y-auto text-muted">
              {failedEmails.map((email) => (
                <li key={email}>{email}</li>
              ))}
            </ul>
          </details>
        </Notice>
      )}

      {status === "sent" && (
        <section className={`${cardClass} flex flex-col gap-5 p-5`}>
          <h2 className={panelTitleClass}>Resultado da campanha</h2>
          <ResultBar value={sent} total={done} label="receberam" base="dos envios" />
          <ResultBar value={failed} total={done} label="não receberam" base="dos envios" />
          <p className={hintClass}>“Receberam” conta os e-mails aceitos pelo servidor de envio.</p>
        </section>
      )}

      <section className="flex flex-col gap-1 text-sm">
        <h2 className="text-[15px]/[22px] font-semibold">Assunto</h2>
        <p className="text-muted">{campaign.subject}</p>
      </section>
      <EmailPreview content={campaign} senderName={sender?.name ?? ""} />
    </div>
  );
}
