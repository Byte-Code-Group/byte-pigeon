import { notFound, redirect } from "next/navigation";
import { getServices } from "@/server/services";
import { requireWorkspace } from "@/server/session";
import { NotFoundError } from "@/server/shared/errors";

export async function loadCampaign(params: Promise<{ id: string }>) {
  const { id } = await params;
  const { user, workspace } = await requireWorkspace();
  const data = await getServices()
    .campaigns.reviewCampaign(workspace.id, id)
    .catch((error) => (error instanceof NotFoundError ? notFound() : Promise.reject(error)));
  return { user, workspace, ...data };
}

/** For the editing steps: a campaign that already went out shows its result instead. */
export async function loadDraft(params: Promise<{ id: string }>) {
  const data = await loadCampaign(params);
  if (data.campaign.status !== "draft") redirect(`/campaigns/${data.campaign.id}`);
  return data;
}
