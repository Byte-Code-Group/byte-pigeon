import { Pigeon } from "@/components/pigeon";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-4">
      <p className="flex items-center gap-3 text-2xl font-medium">
        <Pigeon className="h-10" />
        Byte Pigeon
      </p>
      <p className="-mt-4 text-sm text-muted">E-mail marketing que chega com cuidado.</p>
      {children}
    </main>
  );
}
