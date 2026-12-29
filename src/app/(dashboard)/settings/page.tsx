import Link from "next/link";
import { ThemePicker } from "@/components/theme-picker";
import { cardClass, panelTitleClass, titleClass } from "@/components/ui";

const LINKS = [
  { href: "/domains", title: "Domínios", text: "De onde seus e-mails saem e os registros de DNS." },
  { href: "/senders", title: "Remetentes", text: "Os nomes e endereços que aparecem para quem recebe." },
];

export default function SettingsPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <h1 className={`${titleClass} mb-2`}>Configurações</h1>
      {LINKS.map(({ href, title, text }) => (
        <Link key={href} href={href} className={`${cardClass} p-5 hover:bg-raised`}>
          <h2 className={panelTitleClass}>{title}</h2>
          <p className="mt-1 text-sm text-muted">{text}</p>
        </Link>
      ))}
      <section className={`${cardClass} flex flex-col gap-3 p-5`}>
        <h2 className={panelTitleClass}>Aparência</h2>
        <ThemePicker />
      </section>
    </div>
  );
}
