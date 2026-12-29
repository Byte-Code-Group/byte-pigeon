import Link from "next/link";
import { Suspense } from "react";
import { formatPeople } from "@/components/format";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Steps } from "@/components/steps";
import { buttonClass, linkClass, titleClass } from "@/components/ui";
import { loadDraft } from "../load";

export default function AudiencePage({ params }: PageProps<"/campaigns/[id]/audience">) {
  return (
    <Suspense fallback={<Loading />}>
      <Audience params={params} />
    </Suspense>
  );
}

async function Audience({ params }: Pick<PageProps<"/campaigns/[id]/audience">, "params">) {
  const { campaign, audience } = await loadDraft(params);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={titleClass}>Quem vai receber</h1>
        <Link href={`/campaigns/${campaign.id}/review`} className={buttonClass}>
          Revisar envio
        </Link>
      </div>
      <Steps campaignId={campaign.id} current="audience" />
      {audience > 0 ? (
        <div className="flex max-w-xl items-start gap-3 rounded-xl border border-control bg-selected p-4 text-sm">
          <Icon name="check" className="mt-0.5" />
          <div>
            <p className="font-semibold">Todos os inscritos · {formatPeople(audience)}</p>
            <p className="text-muted">Quem pediu para sair não recebe.</p>
          </div>
        </div>
      ) : (
        <Notice tone="warning" title="Ainda não há ninguém para receber">
          <Link href="/contacts" className={linkClass}>Adicionar contatos</Link>
        </Notice>
      )}
    </div>
  );
}
