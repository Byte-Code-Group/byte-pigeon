import { randomUUID } from "node:crypto";
import type { Contact, ContactRepository } from "../contacts/contact";
import { signUnsubscribeToken } from "../contacts/unsubscribe-token";
import type { Mailer, OutboundEmail } from "../mail/mailer";
import type { Sender, SenderRepository } from "../senders/sender";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors";
import type { Campaign, CampaignContent, CampaignRepository, DeliveryCounts } from "./campaign";
import { composeHtml, composeText, findContentIssues, type ContentIssue } from "./email-content";
import { renderTemplate, type MergeData } from "./template";

export interface SendResult {
  sent: number;
  failed: number;
  /** Recipients that already received this campaign in a previous run. */
  skipped: number;
}

export type CampaignInput = CampaignContent;

export interface CampaignSummary extends Campaign {
  deliveries: DeliveryCounts;
}

export interface CampaignReview {
  campaign: Campaign;
  sender: Sender | null;
  /** How many people the campaign would reach now. */
  audience: number;
  issues: ContentIssue[];
  canSend: boolean;
}

interface Deps {
  campaigns: CampaignRepository;
  contacts: ContactRepository;
  senders: SenderRepository;
  mailer: Mailer;
  appUrl: string;
  unsubscribeSecret: string;
  now?: () => Date;
}

const NO_DELIVERIES: DeliveryCounts = { sent: 0, failed: 0 };

function formatAddress(sender: Sender): string {
  return `"${sender.name.replace(/["\\]/g, "\\$&")}" <${sender.email}>`;
}

export function createCampaignService({
  campaigns,
  contacts,
  senders,
  mailer,
  appUrl,
  unsubscribeSecret,
  now = () => new Date(),
}: Deps) {
  async function findOwnedSender(workspaceId: string, senderId: string): Promise<Sender | null> {
    const sender = senderId ? await senders.findById(senderId) : null;
    return sender?.workspaceId === workspaceId ? sender : null;
  }

  async function findOwned(workspaceId: string, id: string): Promise<Campaign> {
    const campaign = await campaigns.findById(id);
    if (campaign?.workspaceId !== workspaceId) throw new NotFoundError("Campanha não encontrada.");
    return campaign;
  }

  async function parseContent(workspaceId: string, input: CampaignInput): Promise<CampaignContent> {
    if (!(await findOwnedSender(workspaceId, input.senderId))) {
      throw new ValidationError("Escolha quem envia esta campanha.");
    }
    // Drafts may be incomplete: what is missing only matters when reviewing and sending.
    return {
      senderId: input.senderId,
      name: input.name.trim(),
      subject: input.subject.trim(),
      preheader: input.preheader.trim(),
      html: input.html,
      text: input.text,
    };
  }

  function render(campaign: Campaign, sender: Sender, data: MergeData) {
    return {
      from: formatAddress(sender),
      subject: renderTemplate(campaign.subject, data),
      html: renderTemplate(composeHtml(campaign, sender.name), data, { html: true }),
      text: renderTemplate(composeText(campaign), data),
    };
  }

  function buildEmail(campaign: Campaign, sender: Sender, contact: Contact): OutboundEmail {
    const token = encodeURIComponent(signUnsubscribeToken(contact.id, unsubscribeSecret));
    const unsubscribeUrl = new URL(`/unsubscribe/${token}`, appUrl).toString();
    const oneClickUrl = new URL(`/api/unsubscribe/${token}`, appUrl).toString();
    const { email, firstName, lastName } = contact;
    return {
      ...render(campaign, sender, { email, firstName, lastName, unsubscribeUrl }),
      to: email,
      headers: {
        // RFC 8058 one-click unsubscribe, required by Gmail/Yahoo bulk sender rules.
        "List-Unsubscribe": `<${oneClickUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    };
  }

  async function review(workspaceId: string, id: string): Promise<CampaignReview> {
    const campaign = await findOwned(workspaceId, id);
    const [sender, audience] = await Promise.all([
      findOwnedSender(workspaceId, campaign.senderId),
      contacts.countSubscribed(workspaceId),
    ]);
    const issues = findContentIssues(campaign);
    const canSend = sender !== null && audience > 0 && !issues.some((issue) => issue.blocking);
    return { campaign, sender, audience, issues, canSend };
  }

  async function deliver(campaign: Campaign, sender: Sender, runId: string): Promise<SendResult> {
    const [recipients, delivered] = await Promise.all([
      contacts.listSubscribed(campaign.workspaceId),
      campaigns.deliveredContactIds(campaign.id),
    ]);
    const result: SendResult = { sent: 0, failed: 0, skipped: 0 };

    for (const contact of recipients) {
      if (delivered.has(contact.id)) {
        result.skipped++;
        continue;
      }
      // shortcut: the email in flight when a send is interrupted and resumed at once may repeat; use a queue to fix.
      if (!(await campaigns.isRunning(campaign.id, runId))) return result;

      const record = { campaignId: campaign.id, contactId: contact.id };
      let messageId: string;
      try {
        ({ messageId } = await mailer.send(buildEmail(campaign, sender, contact)));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await campaigns.recordDelivery({ ...record, status: "failed", messageId: null, error: message, at: now() });
        result.failed++;
        continue;
      }
      await campaigns.recordDelivery({ ...record, status: "sent", messageId, error: null, at: now() });
      result.sent++;
    }

    await campaigns.finish(campaign.id, runId, now());
    return result;
  }

  /** Validates and claims the campaign; the returned function does the slow part. */
  async function startSending(workspaceId: string, id: string): Promise<() => Promise<SendResult>> {
    const { campaign, sender, audience, issues } = await review(workspaceId, id);
    if (campaign.status === "sent") throw new ConflictError("Esta campanha já foi enviada.");
    if (!sender) throw new ValidationError("O remetente desta campanha não existe mais.");
    const blocking = issues.find((issue) => issue.blocking);
    if (blocking) throw new ValidationError(blocking.message);
    if (audience === 0) throw new ValidationError("Ainda não há ninguém para receber.");

    const runId = randomUUID();
    if (!(await campaigns.claim(id, runId))) throw new ConflictError("Esta campanha já está sendo enviada.");

    return async () => {
      try {
        return await deliver(campaign, sender, runId);
      } catch (error) {
        // Leave it resumable instead of stuck in "sending", unless another run took over.
        if (await campaigns.isRunning(id, runId)) await campaigns.interrupt(id);
        throw error;
      }
    };
  }

  return {
    async createCampaign(workspaceId: string, input: CampaignInput): Promise<Campaign> {
      return campaigns.create({ workspaceId, ...(await parseContent(workspaceId, input)) });
    },

    async updateCampaign(workspaceId: string, id: string, input: CampaignInput): Promise<void> {
      await findOwned(workspaceId, id);
      if (!(await campaigns.updateDraft(id, await parseContent(workspaceId, input)))) {
        throw new ConflictError("Só dá para mudar uma campanha em rascunho.");
      }
    },

    async listCampaigns(workspaceId: string): Promise<CampaignSummary[]> {
      const list = await campaigns.list(workspaceId);
      const counts = await campaigns.deliveryCounts(list.map((c) => c.id));
      return list.map((c) => ({ ...c, deliveries: counts.get(c.id) ?? NO_DELIVERIES }));
    },

    async getCampaign(workspaceId: string, id: string): Promise<CampaignSummary> {
      const campaign = await findOwned(workspaceId, id);
      const counts = await campaigns.deliveryCounts([id]);
      return { ...campaign, deliveries: counts.get(id) ?? NO_DELIVERIES };
    },

    reviewCampaign: review,

    /** Addresses whose last attempt failed. */
    async listFailedEmails(workspaceId: string, id: string): Promise<string[]> {
      await findOwned(workspaceId, id);
      const [failed, all] = await Promise.all([campaigns.failedContactIds(id), contacts.list(workspaceId)]);
      return all.filter((c) => failed.has(c.id)).map((c) => c.email);
    },

    async sendTest(workspaceId: string, id: string, to: { email: string; name: string }): Promise<void> {
      const campaign = await findOwned(workspaceId, id);
      const sender = await findOwnedSender(workspaceId, campaign.senderId);
      if (!sender) throw new ValidationError("O remetente desta campanha não existe mais.");
      const [firstName, ...rest] = to.name.split(" ");
      const email = render(campaign, sender, {
        email: to.email,
        firstName,
        lastName: rest.join(" "),
        // There is no contact behind a test, so the link leads to the "invalid link" message.
        unsubscribeUrl: new URL("/unsubscribe/teste", appUrl).toString(),
      });
      await mailer.send({ ...email, to: to.email, subject: `[Teste] ${email.subject}` });
    },

    startSending,

    async sendCampaign(workspaceId: string, id: string): Promise<SendResult> {
      return (await startSending(workspaceId, id))();
    },

    async interruptCampaign(workspaceId: string, id: string): Promise<void> {
      await findOwned(workspaceId, id);
      if (!(await campaigns.interrupt(id))) throw new ConflictError("Esta campanha não está sendo enviada.");
    },
  };
}

export type CampaignService = ReturnType<typeof createCampaignService>;
