import type { CampaignContent } from "@/server/campaigns/campaign";
import { composeHtml } from "@/server/campaigns/email-content";
import { renderTemplate } from "@/server/campaigns/template";

const SAMPLE = { email: "maria@exemplo.com", firstName: "Maria", lastName: "Silva", unsubscribeUrl: "#" };

export function EmailPreview({ content, senderName }: { content: CampaignContent; senderName: string }) {
  return (
    <section className="flex w-full max-w-90 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px]/[22px] font-semibold">Prévia</h2>
        <span className="text-[13px] text-faint">Celular</span>
      </div>
      {/* Sandboxed: campaign HTML never runs scripts in the dashboard origin. */}
      <iframe
        title="Prévia do e-mail no celular"
        sandbox=""
        srcDoc={renderTemplate(composeHtml(content, senderName), SAMPLE, { html: true })}
        className="h-140 w-full rounded-xl border bg-white"
        style={{ colorScheme: "light" }}
      />
    </section>
  );
}
