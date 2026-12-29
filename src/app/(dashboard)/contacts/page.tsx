import { Suspense } from "react";
import { Badge } from "@/components/badge";
import { ContactForm } from "@/components/contact-form";
import { EmptyState } from "@/components/empty-state";
import { formatDate } from "@/components/format";
import { Loading } from "@/components/loading";
import { cardClass, tableHeadClass, titleClass } from "@/components/ui";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { addContact } from "./actions";
import { CorpoOrdenavel, TabelaOrdenavel, ThOrdenavel } from "@/components/tabela-ordenavel";

export default function ContactsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className={titleClass}>Contatos</h1>
      <ContactForm action={addContact} />
      <Suspense fallback={<Loading />}>
        <ContactsTable />
      </Suspense>
    </div>
  );
}

async function ContactsTable() {
  const { workspace } = await requireWorkspace();
  const contacts = await getServices().contacts.listContacts(workspace.id);

  if (contacts.length === 0) {
    return <EmptyState title="Nenhum contato ainda" text="Adicione só quem pediu para receber seus e-mails." />;
  }
  return (
    <div className={`${cardClass} overflow-x-auto`}>
      <TabelaOrdenavel className="w-full text-left text-sm">
        <thead className={tableHeadClass}>
          <tr>
            <ThOrdenavel className="px-4 py-2 font-medium">E-mail</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 font-medium">Nome</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 font-medium">Estado</ThOrdenavel>
            <ThOrdenavel className="px-4 py-2 font-medium">Adicionado em</ThOrdenavel>
          </tr>
        </thead>
        <CorpoOrdenavel>
          {contacts.map((c) => (
            <tr key={c.id} className="border-b last:border-0">
              <td className="px-4 py-3 font-medium">{c.email}</td>
              <td className="px-4 py-3 text-muted">{[c.firstName, c.lastName].filter(Boolean).join(" ") || "—"}</td>
              <td className="px-4 py-3">
                {c.status === "subscribed" ? (
                  <Badge icon="check" tone="success">Inscrito</Badge>
                ) : (
                  <Badge icon="pause" tone="neutral">Saiu da lista</Badge>
                )}
              </td>
              <td className="px-4 py-3 text-muted tabular-nums">{formatDate(c.createdAt)}</td>
            </tr>
          ))}
        </CorpoOrdenavel>
      </TabelaOrdenavel>
    </div>
  );
}
