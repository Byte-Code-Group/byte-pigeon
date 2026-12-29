import Link from "next/link";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { EmailPreview } from "@/components/email-preview";
import { formatPeople } from "@/components/format";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Steps } from "@/components/steps";
import { cardClass, linkClass, titleClass } from "@/components/ui";
import { sendCampaign, sendTest } from "../../actions";
import { loadDraft } from "../load";

export default function ReviewPage({ params }: PageProps<"/campaigns/[id]/review">) {
  return (
    <Suspense fallback={<Loading />}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: Pick<PageProps<"/campaigns/[id]/review">, "params">) {
  const { campaign, sender, audience, issues, canSend } = await loadDraft(params);
  const edit = `/campaigns/${campaign.id}/edit`;
  const problem = (field: string) => issues.find((issue) => issue.field === field)?.message;

  const rows = [
    { label: "De", value: sender && `${sender.name} <${sender.email}>`, problem: sender ? undefined : "Falta o remetente.", href: edit },
    { label: "Assunto", value: campaign.subject, problem: problem("subject"), href: edit },
    {
      label: "Para",
      value: `Todos os inscritos · ${formatPeople(audience)}`,
      problem: audience === 0 ? "Ainda não há ninguém para receber." : undefined,
      href: audience === 0 ? "/contacts" : `/campaigns/${campaign.id}/audience`,
    },
    { label: "Quando", value: "Agora" },
    { label: "Texto", value: "Pronto", problem: problem("content"), href: edit },
    { label: "Links", value: "Nenhum link sem endereço", problem: problem("links"), href: edit },
    { label: "Imagens", value: "Nenhuma sem descrição", problem: problem("images"), href: edit },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className={titleClass}>Revisar e enviar</h1>
      <Steps campaignId={campaign.id} current="review" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22.5rem)]">
        <div className="flex flex-col gap-6">
          <dl className={`${cardClass} divide-y px-5`}>
            {rows.map((row) => (
              <div key={row.label} className="flex items-start gap-3 py-3 text-sm">
                <Icon
                  name={row.problem ? "warning" : "check"}
                  className={`mt-0.5 ${row.problem ? "text-warning" : "text-success"}`}
                />
                <dt className="w-20 shrink-0 text-muted">{row.label}</dt>
                <dd className="min-w-0 flex-1 font-medium wrap-break-word">{row.problem ?? row.value}</dd>
                {row.href && (
                  <Link href={row.href} className={linkClass} aria-label={`Mudar ${row.label.toLowerCase()}`}>
                    Mudar
                  </Link>
                )}
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <ActionButton action={sendTest.bind(null, campaign.id)} busy="Enviando teste" variant="secondary">
              Enviar teste para mim
            </ActionButton>
            <div className="flex flex-col gap-2">
              <ActionButton action={sendCampaign.bind(null, campaign.id)} busy="Enviando" disabled={!canSend}>
                Enviar para {formatPeople(audience)}
              </ActionButton>
              <p className="text-[13px] text-muted">
                {canSend ? "Depois de enviar, não dá para voltar atrás." : "Corrija os itens acima para liberar o envio."}
              </p>
            </div>
          </div>
        </div>
        <EmailPreview content={campaign} senderName={sender?.name ?? ""} />
      </div>
    </div>
  );
}
