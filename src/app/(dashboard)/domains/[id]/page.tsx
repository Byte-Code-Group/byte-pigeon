import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { VerifiedBadge } from "@/components/badge";
import { DnsRecordsTable } from "@/components/dns-records-table";
import { formatDateTime } from "@/components/format";
import { Loading } from "@/components/loading";
import { titleClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { NotFoundError } from "@/server/shared/errors";
import { verifyDomain } from "../actions";

export default function DomainPage({ params }: PageProps<"/domains/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <DomainDetail params={params} />
    </Suspense>
  );
}

async function DomainDetail({ params }: Pick<PageProps<"/domains/[id]">, "params">) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const { domain, records } = await getServices()
    .domains.getDomain(workspace.id, id)
    .catch((error) => (error instanceof NotFoundError ? notFound() : Promise.reject(error)));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className={titleClass}>{domain.name}</h1>
        <p className="mt-2 flex items-center gap-2 text-[13px] text-faint">
          <VerifiedBadge verified={domain.status === "verified"} />
          {domain.lastCheckedAt && `Conferido em ${formatDateTime(domain.lastCheckedAt)}`}
        </p>
      </div>
      <p className="text-sm text-muted">
        Crie estes registros onde você administra o DNS do domínio. Se já existe um registro SPF, inclua
        nele o trecho <code>include:</code> em vez de criar outro.
      </p>
      <DnsRecordsTable records={records} />
      <ActionButton action={verifyDomain.bind(null, domain.id)} busy="Conferindo">Conferir DNS</ActionButton>
    </div>
  );
}
