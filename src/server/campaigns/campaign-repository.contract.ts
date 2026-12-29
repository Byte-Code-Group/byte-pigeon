import { beforeEach, describe, expect, it } from "vitest";
import type { ContactRepository } from "../contacts/contact";
import type { CampaignRepository, DeliveryRecord, NewCampaign } from "./campaign";

const RUN_A = "00000000-0000-4000-8000-00000000000a";
const RUN_B = "00000000-0000-4000-8000-00000000000b";

interface Fixtures {
  campaigns: CampaignRepository;
  contacts: ContactRepository;
  /** Persists a workspace with a sender and returns their ids. */
  createWorkspaceWithSender: () => Promise<{ workspaceId: string; senderId: string }>;
}

/** Behaviour every CampaignRepository implementation must honour. */
export function campaignRepositoryContract(makeRepos: () => Fixtures) {
  describe("CampaignRepository contract", () => {
    let repo: CampaignRepository;
    let contacts: ContactRepository;
    let createWorkspaceWithSender: Fixtures["createWorkspaceWithSender"];
    let ids: { workspaceId: string; senderId: string };
    let input: NewCampaign;

    beforeEach(async () => {
      ({ campaigns: repo, contacts, createWorkspaceWithSender } = makeRepos());
      ids = await createWorkspaceWithSender();
      input = { ...ids, name: "Launch", subject: "Hi", preheader: "Psst", html: "<p>Hi</p>", text: "Hi" };
    });

    it("creates a draft campaign", async () => {
      const campaign = await repo.create(input);
      expect(campaign).toMatchObject({ ...input, status: "draft", sentAt: null });
      expect(await repo.findById(campaign.id)).toEqual(campaign);
    });

    it("returns null for an unknown id", async () => {
      expect(await repo.findById("00000000-0000-0000-0000-000000000000")).toBeNull();
    });

    it("lists a workspace's campaigns newest first", async () => {
      await repo.create({ ...input, name: "first" });
      await repo.create({ ...input, name: "second" });
      await repo.create({ ...input, ...(await createWorkspaceWithSender()), name: "other" });
      expect((await repo.list(ids.workspaceId)).map((c) => c.name)).toEqual(["second", "first"]);
    });

    it("updates drafts only", async () => {
      const { id } = await repo.create(input);
      const { workspaceId: _, ...content } = { ...input, subject: "New" };
      expect(await repo.updateDraft(id, content)).toBe(true);
      expect(await repo.findById(id)).toMatchObject({ subject: "New" });

      await repo.claim(id, RUN_A);
      expect(await repo.updateDraft(id, { ...content, subject: "Late" })).toBe(false);
      expect(await repo.findById(id)).toMatchObject({ subject: "New", status: "sending" });
    });

    it("lets a single run claim and finish a campaign", async () => {
      const { id } = await repo.create(input);
      const at = new Date("2026-01-01T00:00:00Z");
      expect(await repo.claim(id, RUN_A)).toBe(true);
      expect(await repo.claim(id, RUN_B)).toBe(false);
      expect(await repo.isRunning(id, RUN_A)).toBe(true);
      expect(await repo.isRunning(id, RUN_B)).toBe(false);

      await repo.finish(id, RUN_B, at);
      expect(await repo.findById(id)).toMatchObject({ status: "sending", sentAt: null });
      await repo.finish(id, RUN_A, at);
      expect(await repo.findById(id)).toMatchObject({ status: "sent", sentAt: at });
      expect(await repo.claim(id, RUN_B)).toBe(false);
    });

    it("interrupts only a sending campaign, and the old run stays dead after a new claim", async () => {
      const { id } = await repo.create(input);
      expect(await repo.interrupt(id)).toBe(false);
      await repo.claim(id, RUN_A);
      expect(await repo.interrupt(id)).toBe(true);
      expect(await repo.isRunning(id, RUN_A)).toBe(false);

      expect(await repo.claim(id, RUN_B)).toBe(true);
      expect(await repo.isRunning(id, RUN_A)).toBe(false);
    });

    it("upserts deliveries and reports only successful ones", async () => {
      const campaign = await repo.create(input);
      const contact = (email: string) =>
        contacts.create({ workspaceId: ids.workspaceId, email, firstName: null, lastName: null });
      const a = await contact("a@x.com");
      const b = await contact("b@x.com");
      const base: Omit<DeliveryRecord, "contactId" | "status"> = {
        campaignId: campaign.id,
        messageId: null,
        error: null,
        at: new Date("2026-01-01T00:00:00Z"),
      };

      await repo.recordDelivery({ ...base, contactId: a.id, status: "failed", error: "boom" });
      await repo.recordDelivery({ ...base, contactId: b.id, status: "sent", messageId: "<b>" });
      expect(await repo.deliveredContactIds(campaign.id)).toEqual(new Set([b.id]));
      expect(await repo.failedContactIds(campaign.id)).toEqual(new Set([a.id]));
      const other = await repo.create(input);
      expect(await repo.deliveryCounts([campaign.id, other.id])).toEqual(
        new Map([[campaign.id, { sent: 1, failed: 1 }]]),
      );
      expect(await repo.deliveryCounts([])).toEqual(new Map());

      await repo.recordDelivery({ ...base, contactId: a.id, status: "sent", messageId: "<a>" });
      expect(await repo.deliveredContactIds(campaign.id)).toEqual(new Set([a.id, b.id]));
    });
  });
}
