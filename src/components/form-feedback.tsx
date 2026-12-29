import type { ActionState } from "@/server/shared/action-state";
import { Icon } from "./icon";

export function FormFeedback({ state }: { state: ActionState }) {
  if (!state) return null;
  if (state.ok) {
    return state.message ? (
      <p role="status" className="flex items-start gap-1.5 text-sm text-success">
        <Icon name="check" className="mt-0.5" />
        {state.message}
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="flex items-start gap-1.5 text-sm text-danger">
      <Icon name="warning" className="mt-0.5" />
      {state.error}
    </p>
  );
}
