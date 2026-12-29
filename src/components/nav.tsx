"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const ITEMS: { href: string; label: string; icon: IconName; prefixes: string[] }[] = [
  { href: "/campaigns", label: "Campanhas", icon: "campaigns", prefixes: ["/campaigns"] },
  { href: "/contacts", label: "Contatos", icon: "contacts", prefixes: ["/contacts"] },
  { href: "/settings", label: "Configurações", icon: "settings", prefixes: ["/settings", "/domains", "/senders"] },
];

export function Nav() {
  return <NavLinks pathname={usePathname()} />;
}

export function NavLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="Principal" className="flex flex-wrap gap-1 md:flex-col">
      {ITEMS.map(({ href, label, icon, prefixes }) => {
        const active = prefixes.some((prefix) => pathname.startsWith(prefix));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-selected text-ink" : "text-muted hover:bg-raised"}`}
          >
            <Icon name={icon} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
