import { and, count, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "../db/client";
import { campaigns, deliveries } from "../db/schema";
import type {
  Campaign,
  CampaignContent,
  CampaignRepository,
  DeliveryCounts,
  DeliveryRecord,
  DeliveryStatus,
  NewCampaign,
} from "./campaign";

const columns = {
  id: campaigns.id,
  workspaceId: campaigns.workspaceId,
  senderId: campaigns.senderId,
  name: campaigns.name,
  subject: campaigns.subject,
  preheader: campaigns.preheader,
  html: campaigns.html,
  text: campaigns.text,
  status: campaigns.status,
  createdAt: campaigns.createdAt,
  sentAt: campaigns.sentAt,
};

export class DrizzleCampaignRepository implements CampaignRepository {
  constructor(private readonly db: Db) {}

  async create(input: NewCampaign): Promise<Campaign> {
    const [row] = await this.db.insert(campaigns).values(input).returning(columns);
    return row;
  }

  async findById(id: string) {
    const [row] = await this.db.select(columns).from(campaigns).where(eq(campaigns.id, id));
    return row ?? null;
  }

  list(workspaceId: string) {
    return this.db
      .select(columns)
      .from(campaigns)
      .where(eq(campaigns.workspaceId, workspaceId))
      .orderBy(desc(campaigns.createdAt), desc(campaigns.id));
  }

  async updateDraft(id: string, content: CampaignContent) {
    const rows = await this.db
      .update(campaigns)
      .set(content)
      .where(and(eq(campaigns.id, id), eq(campaigns.status, "draft")))
      .returning({ id: campaigns.id });
    return rows.length > 0;
  }

  async claim(id: string, runId: string) {
    const rows = await this.db
      .update(campaigns)
      .set({ status: "sending", runId })
      .where(and(eq(campaigns.id, id), inArray(campaigns.status, ["draft", "interrupted"])))
      .returning({ id: campaigns.id });
    return rows.length > 0;
  }

  async isRunning(id: string, runId: string) {
    const rows = await this.db.select({ id: campaigns.id }).from(campaigns).where(this.ownedBy(id, runId));
    return rows.length > 0;
  }

  async finish(id: string, runId: string, sentAt: Date) {
    await this.db.update(campaigns).set({ status: "sent", sentAt }).where(this.ownedBy(id, runId));
  }

  async interrupt(id: string) {
    const rows = await this.db
      .update(campaigns)
      .set({ status: "interrupted" })
      .where(and(eq(campaigns.id, id), eq(campaigns.status, "sending")))
      .returning({ id: campaigns.id });
    return rows.length > 0;
  }

  deliveredContactIds(campaignId: string) {
    return this.contactIds(campaignId, "sent");
  }

  failedContactIds(campaignId: string) {
    return this.contactIds(campaignId, "failed");
  }

  async deliveryCounts(campaignIds: string[]) {
    const result = new Map<string, DeliveryCounts>();
    if (campaignIds.length === 0) return result;
    const rows = await this.db
      .select({ campaignId: deliveries.campaignId, status: deliveries.status, total: count() })
      .from(deliveries)
      .where(inArray(deliveries.campaignId, campaignIds))
      .groupBy(deliveries.campaignId, deliveries.status);
    for (const { campaignId, status, total } of rows) {
      result.set(campaignId, { sent: 0, failed: 0, ...result.get(campaignId), [status]: total });
    }
    return result;
  }

  async recordDelivery(record: DeliveryRecord) {
    const { campaignId: _, contactId: __, ...changes } = record;
    await this.db
      .insert(deliveries)
      .values(record)
      .onConflictDoUpdate({ target: [deliveries.campaignId, deliveries.contactId], set: changes });
  }

  private ownedBy(id: string, runId: string) {
    return and(eq(campaigns.id, id), eq(campaigns.runId, runId), eq(campaigns.status, "sending"));
  }

  private async contactIds(campaignId: string, status: DeliveryStatus) {
    const rows = await this.db
      .select({ contactId: deliveries.contactId })
      .from(deliveries)
      .where(and(eq(deliveries.campaignId, campaignId), eq(deliveries.status, status)));
    return new Set(rows.map((r) => r.contactId));
  }
}
