import Link from "next/link";
import { Suspense } from "react";
import { Nav, NavLinks } from "@/components/nav";
import { Pigeon } from "@/components/pigeon";
import { requireWorkspace } from "@/server/session";
import { signOut } from "../(auth)/actions";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <header className="flex flex-col gap-4 border-b bg-panel p-4 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:gap-6 md:border-r md:border-b-0">
        <Link href="/campaigns" className="flex items-center gap-2 px-2 text-lg font-medium">
          <Pigeon className="h-7" />
          Byte Pigeon
        </Link>
        <Suspense fallback={<NavLinks />}>
          <Nav />
        </Suspense>
        <div className="flex items-center justify-between gap-2 px-3 text-[13px] text-faint md:mt-auto md:flex-col md:items-start">
          <Suspense>
            <WorkspaceName />
          </Suspense>
          <form action={signOut}>
            <button type="submit" className="rounded-lg font-medium text-accent hover:underline">
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="w-full min-w-0 max-w-6xl p-4 md:p-8">{children}</main>
    </div>
  );
}

async function WorkspaceName() {
  const { workspace } = await requireWorkspace();
  return <span className="max-w-full truncate">{workspace.name}</span>;
}
