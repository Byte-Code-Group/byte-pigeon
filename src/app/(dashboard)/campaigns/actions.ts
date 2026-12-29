"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { CampaignContent } from "@/server/campaigns/campaign";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { toActionError, type ActionState } from "@/server/shared/action-state";

export async function createCampaign(_: ActionState): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  let id: string;
  try {
    const { campaigns, senders } = getServices();
    const [sender] = await senders.listSenders(workspace.id);
    const campaign = await campaigns.createCampaign(workspace.id, {
      senderId: sender?.id ?? "",
      name: "",
      subject: "",
      preheader: "",
      html: "",
      text: "",
    });
    id = campaign.id;
  } catch (error) {
    return toActionError(error);
  }
  redirect(`/campaigns/${id}/edit`);
}

export async function saveCampaign(id: string, content: CampaignContent): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    // Server action arguments are untrusted input: keep only the known fields, as strings.
    await getServices().campaigns.updateCampaign(workspace.id, id, {
      senderId: String(content.senderId),
      name: String(content.name),
      subject: String(content.subject),
      preheader: String(content.preheader),
      html: String(content.html),
      text: String(content.text),
    });
    return { ok: true };
  } catch (error) {
    return toActionError(error);
  }
}

export async function sendTest(id: string, _: ActionState): Promise<ActionState> {
  const { user, workspace } = await requireWorkspace();
  try {
    await getServices().campaigns.sendTest(workspace.id, id, user);
    return { ok: true, message: `Teste enviado para ${user.email}.` };
  } catch (error) {
    return toActionError(error);
  }
}

export async function sendCampaign(id: string, _: ActionState): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    // Keeps sending after the response, so the page can be closed.
    after(await getServices().campaigns.startSending(workspace.id, id));
  } catch (error) {
    return toActionError(error);
  }
  revalidatePath("/campaigns", "layout");
  redirect(`/campaigns/${id}`);
}

export async function interruptCampaign(id: string, _: ActionState): Promise<ActionState> {
  const { workspace } = await requireWorkspace();
  try {
    await getServices().campaigns.interruptCampaign(workspace.id, id);
    revalidatePath("/campaigns", "layout");
    return { ok: true };
  } catch (error) {
    return toActionError(error);
  }
}
