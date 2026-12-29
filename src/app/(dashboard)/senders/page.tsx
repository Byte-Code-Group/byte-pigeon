import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { SenderForm } from "@/components/sender-form";
import { cardClass, titleClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addSender } from "./actions";

export default function SendersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className={titleClass}>Remetentes</h1>
        <p className="text-sm text-muted">Os nomes e endereços que aparecem para quem recebe.</p>
      </div>
      <Suspense fallback={<Loading />}>
        <Senders />
      </Suspense>
    </div>
  );
}

async function Senders() {
  const { workspace } = await requireWorkspace();
  const { domains, senders } = getServices();
  const [domainList, senderList] = await Promise.all([
    domains.listDomains(workspace.id),
    senders.listSenders(workspace.id),
  ]);
  const verified = domainList.filter((d) => d.status === "verified").map((d) => d.name);

  return (
    <>
      <SenderForm action={addSender} verifiedDomains={verified} />
      {senderList.length === 0 ? (
        <EmptyState title="Nenhum remetente ainda" text="Cadastre o primeiro para criar campanhas." />
      ) : (
      <ul className={`${cardClass} divide-y`}>
        {senderList.map((s) => (
          <li key={s.id} className="flex justify-between p-4">
            <span className="font-medium">{s.name}</span>
            <span className="text-sm text-faint">{s.email}</span>
          </li>
        ))}
      </ul>
      )}
    </>
  );
}
