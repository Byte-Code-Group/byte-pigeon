import Link from "next/link";
import { Suspense } from "react";
import { VerifiedBadge } from "@/components/badge";
import { DomainForm } from "@/components/domain-form";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { cardClass, titleClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addDomain } from "./actions";

export default function DomainsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className={titleClass}>Domínios</h1>
        <p className="text-sm text-muted">
          Cadastre o domínio de onde seus e-mails saem e publique os registros de DNS que mostramos.
        </p>
      </div>
      <DomainForm action={addDomain} />
      <Suspense fallback={<Loading />}>
        <DomainList />
      </Suspense>
    </div>
  );
}

async function DomainList() {
  const { workspace } = await requireWorkspace();
  const domains = await getServices().domains.listDomains(workspace.id);

  if (domains.length === 0) {
    return <EmptyState title="Nenhum domínio ainda" text="Cadastre o primeiro para poder enviar." />;
  }
  return (
    <ul className={`${cardClass} divide-y`}>
      {domains.map((d) => (
        <li key={d.id}>
          <Link href={`/domains/${d.id}`} className="flex justify-between p-4 hover:bg-raised">
            <span className="font-medium">{d.name}</span>
            <VerifiedBadge verified={d.status === "verified"} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
