import { Suspense } from "react";
import { CampaignEditor } from "@/components/campaign-editor";
import { Loading } from "@/components/loading";
import { Steps } from "@/components/steps";
import { getServices } from "@/server/services";
import { saveCampaign } from "../../actions";
import { loadDraft } from "../load";

export default function EditCampaignPage({ params }: PageProps<"/campaigns/[id]/edit">) {
  return (
    <Suspense fallback={<Loading />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/campaigns/[id]/edit">, "params">) {
  const { campaign, workspace } = await loadDraft(params);
  const senders = await getServices().senders.listSenders(workspace.id);
  const { id, senderId, name, subject, preheader, html, text } = campaign;

  return (
    <CampaignEditor
      key={id}
      initial={{ senderId, name, subject, preheader, html, text }}
      senders={senders.map((s) => ({ id: s.id, name: s.name, email: s.email }))}
      save={saveCampaign.bind(null, id)}
      nextHref={`/campaigns/${id}/audience`}
    >
      <Steps campaignId={id} current="edit" />
    </CampaignEditor>
  );
}
