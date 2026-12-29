export type CampaignStatus = "draft" | "sending" | "interrupted" | "sent";

export interface CampaignContent {
  senderId: string;
  name: string;
  subject: string;
  /** Short line inbox apps show after the subject. */
  preheader: string;
  /** Custom HTML; when empty the email is built from `text`. */
  html: string;
  text: string;
}

export interface Campaign extends CampaignContent {
  id: string;
  workspaceId: string;
  status: CampaignStatus;
  createdAt: Date;
  sentAt: Date | null;
}

export interface NewCampaign extends CampaignContent {
  workspaceId: string;
}

export type DeliveryStatus = "sent" | "failed";

export interface DeliveryRecord {
  campaignId: string;
  contactId: string;
  status: DeliveryStatus;
  messageId: string | null;
  error: string | null;
  at: Date;
}

export interface DeliveryCounts {
  sent: number;
  failed: number;
}

export interface CampaignRepository {
  create(input: NewCampaign): Promise<Campaign>;
  findById(id: string): Promise<Campaign | null>;
  list(workspaceId: string): Promise<Campaign[]>;
  /** Returns false, changing nothing, unless the campaign is a draft. */
  updateDraft(id: string, content: CampaignContent): Promise<boolean>;
  /** Atomically moves a draft or interrupted campaign to "sending"; false when another run owns it. */
  claim(id: string, runId: string): Promise<boolean>;
  /** Whether this run still owns the campaign (it wasn't interrupted). */
  isRunning(id: string, runId: string): Promise<boolean>;
  /** Marks the campaign as sent, only if this run still owns it. */
  finish(id: string, runId: string, sentAt: Date): Promise<void>;
  /** Returns false unless the campaign was sending. */
  interrupt(id: string): Promise<boolean>;
  /** Contact ids that already received this campaign successfully. */
  deliveredContactIds(campaignId: string): Promise<Set<string>>;
  /** Contact ids whose last attempt failed. */
  failedContactIds(campaignId: string): Promise<Set<string>>;
  /** Campaigns without deliveries are absent from the map. */
  deliveryCounts(campaignIds: string[]): Promise<Map<string, DeliveryCounts>>;
  /** Upserts the delivery for (campaignId, contactId). */
  recordDelivery(record: DeliveryRecord): Promise<void>;
}
