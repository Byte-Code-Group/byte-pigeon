import type { DnsRecord } from "@/server/domains/dns-records";
import { Badge, VerifiedBadge } from "./badge";
import { tableHeadClass } from "./ui";

function Status({ record }: { record: DnsRecord }) {
  if (!record.ok && !record.required) return <Badge icon="draft" tone="neutral">Recomendado</Badge>;
  return <VerifiedBadge verified={record.ok} />;
}

export function DnsRecordsTable({ records }: { records: DnsRecord[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-panel">
      <table className="w-full text-left text-sm">
        <thead className={tableHeadClass}>
          <tr>
            <th className="p-3">Para quê</th>
            <th className="p-3">Tipo</th>
            <th className="p-3">Nome</th>
            <th className="p-3">Valor</th>
            <th className="p-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.purpose} className="border-b align-top last:border-0">
              <td className="p-3 font-medium">{record.purpose}</td>
              <td className="p-3">{record.type}</td>
              <td className="p-3 font-mono text-xs break-all">{record.host}</td>
              <td className="p-3 font-mono text-xs break-all">{record.value}</td>
              <td className="p-3">
                <Status record={record} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
