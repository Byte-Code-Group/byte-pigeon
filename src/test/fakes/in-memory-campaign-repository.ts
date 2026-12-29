import { randomUUID } from "node:crypto";
import type {
  Campaign,
  CampaignContent,
  CampaignRepository,
  DeliveryCounts,
  DeliveryRecord,
  DeliveryStatus,
  NewCampaign,
} from "@/server/campaigns/campaign";

export class InMemoryCampaignRepository implements CampaignRepository {
  readonly items: Campaign[] = [];
  readonly deliveries: DeliveryRecord[] = [];
  private readonly runs = new Map<string, string>();

  async create(input: NewCampaign): Promise<Campaign> {
    const campaign: Campaign = {
      id: randomUUID(),
      ...input,
      status: "draft",
      createdAt: new Date(),
      sentAt: null,
    };
    this.items.push(campaign);
    return { ...campaign };
  }

  async findById(id: string) {
    const found = this.items.find((c) => c.id === id);
    return found ? { ...found } : null;
  }

  async list(workspaceId: string) {
    return this.items
      .filter((c) => c.workspaceId === workspaceId)
      .map((c) => ({ ...c }))
      .reverse();
  }

  async updateDraft(id: string, content: CampaignContent) {
    const found = this.items.find((c) => c.id === id && c.status === "draft");
    if (found) Object.assign(found, content);
    return Boolean(found);
  }

  async claim(id: string, runId: string) {
    const found = this.items.find((c) => c.id === id && ["draft", "interrupted"].includes(c.status));
    if (!found) return false;
    found.status = "sending";
    this.runs.set(id, runId);
    return true;
  }

  async isRunning(id: string, runId: string) {
    return this.items.some((c) => c.id === id && c.status === "sending") && this.runs.get(id) === runId;
  }

  async finish(id: string, runId: string, sentAt: Date) {
    if (!(await this.isRunning(id, runId))) return;
    Object.assign(this.items.find((c) => c.id === id)!, { status: "sent", sentAt });
  }

  async interrupt(id: string) {
    const found = this.items.find((c) => c.id === id && c.status === "sending");
    if (found) found.status = "interrupted";
    return Boolean(found);
  }

  async deliveredContactIds(campaignId: string) {
    return this.contactIds(campaignId, "sent");
  }

  async failedContactIds(campaignId: string) {
    return this.contactIds(campaignId, "failed");
  }

  async deliveryCounts(campaignIds: string[]) {
    const result = new Map<string, DeliveryCounts>();
    for (const { campaignId, status } of this.deliveries) {
      if (!campaignIds.includes(campaignId)) continue;
      const counts = result.get(campaignId) ?? { sent: 0, failed: 0 };
      counts[status]++;
      result.set(campaignId, counts);
    }
    return result;
  }

  async recordDelivery(record: DeliveryRecord) {
    const index = this.deliveries.findIndex(
      (d) => d.campaignId === record.campaignId && d.contactId === record.contactId,
    );
    if (index >= 0) this.deliveries[index] = record;
    else this.deliveries.push(record);
  }

  private contactIds(campaignId: string, status: DeliveryStatus) {
    return new Set(
      this.deliveries
        .filter((d) => d.campaignId === campaignId && d.status === status)
        .map((d) => d.contactId),
    );
  }
}
