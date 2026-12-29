"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { CampaignContent } from "@/server/campaigns/campaign";
import type { ActionState } from "@/server/shared/action-state";
import { EmailPreview } from "./email-preview";
import { FormFeedback } from "./form-feedback";
import { Icon } from "./icon";
import { buttonClass, cardClass, hintClass, inputClass, labelClass, titleClass } from "./ui";
import { SelectBusca } from "@/components/select-busca";

const MERGE_TAGS = ["{{firstName}}", "{{lastName}}", "{{email}}", "{{unsubscribeUrl}}"];
const IDEAL_SUBJECT_LENGTH = 50;
const AUTOSAVE_DELAY = 1000;

export interface SenderOption {
  id: string;
  name: string;
  email: string;
}

interface Props {
  initial: CampaignContent;
  senders: SenderOption[];
  save: (content: CampaignContent) => Promise<ActionState>;
  nextHref: string;
  /** Step indicator, shown under the title. */
  children?: React.ReactNode;
}

export function CampaignEditor({ initial, senders, save, nextHref, children }: Props) {
  const router = useRouter();
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(true);
  const [result, setResult] = useState<ActionState>(null);
  const [leaving, startLeaving] = useTransition();
  /** Latest content not saved yet. */
  const unsaved = useRef<CampaignContent | null>(null);

  const flush = useCallback(async (): Promise<boolean> => {
    const pending = unsaved.current;
    if (!pending) return true;
    unsaved.current = null;
    let state: ActionState;
    try {
      state = await save(pending);
    } catch {
      state = { ok: false, error: "Não deu para salvar. Confira sua conexão." };
    }
    setResult(state);
    if (state?.ok) {
      setSaved(unsaved.current === null);
      return true;
    }
    // Keep it for the next attempt, unless something newer was typed meanwhile.
    unsaved.current ??= pending;
    return false;
  }, [save]);

  useEffect(() => {
    if (!unsaved.current) return;
    const timer = setTimeout(flush, AUTOSAVE_DELAY);
    return () => clearTimeout(timer);
  }, [content, flush]);

  // Leaving through the menu must not lose the last second of typing.
  useEffect(() => () => void flush(), [flush]);

  function change(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const next = { ...content, [event.target.name]: event.target.value };
    unsaved.current = next;
    setContent(next);
    setSaved(false);
  }

  const sender = senders.find((s) => s.id === content.senderId);
  const senderName = sender?.name ?? "";

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        startLeaving(async () => {
          if (await flush()) router.push(nextHref);
        });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={titleClass}>{content.name || "Nova campanha"}</h1>
        <div className="flex items-center gap-4">
          <span className="text-[13px] text-faint">
            {saved ? "Rascunho salvo" : result && !result.ok ? "Não salvo" : "Salvando…"}
          </span>
          <button type="submit" disabled={leaving} className={buttonClass}>
            Escolher lista
          </button>
        </div>
      </div>
      {children}
      {result && !result.ok && <FormFeedback state={result} />}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22.5rem)]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <h2 className="text-[15px]/[22px] font-semibold">Como aparece na caixa de entrada</h2>
            <div className={`${cardClass} flex items-center gap-4 p-4`}>
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-[#3a4a7c] font-semibold text-white"
              >
                {senderName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 text-sm">
                <p className="truncate font-semibold">{senderName}</p>
                <p className="truncate font-medium">{content.subject || "Sem assunto"}</p>
                <p className="truncate text-faint">{content.preheader}</p>
              </div>
            </div>
          </section>

          <label className={labelClass}>
            Remetente
            <SelectBusca name="senderId" value={content.senderId} onChange={change} className={inputClass}>
              {senders.map((s) => (
                <option key={s.id} value={s.id}>
                  {`${s.name} <${s.email}>`}
                </option>
              ))}
            </SelectBusca>
          </label>
          <div className="flex flex-col gap-1">
            <label className={labelClass}>
              Nome da campanha
              <input name="name" value={content.name} onChange={change} aria-describedby="name-hint" className={inputClass} />
            </label>
            <p id="name-hint" className={hintClass}>Só você vê.</p>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass}>
              Assunto
              <input name="subject" value={content.subject} onChange={change} aria-describedby="subject-hint" className={inputClass} />
            </label>
            <p id="subject-hint" className={hintClass}>
              {content.subject.length} de {IDEAL_SUBJECT_LENGTH} caracteres
              {content.subject.length > IDEAL_SUBJECT_LENGTH && ". Pode aparecer cortado no celular."}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass}>
              Texto de apoio
              <input name="preheader" value={content.preheader} onChange={change} aria-describedby="preheader-hint" className={inputClass} />
            </label>
            <p id="preheader-hint" className={hintClass}>Aparece depois do assunto, em cinza.</p>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass}>
              Texto
              <textarea name="text" value={content.text} onChange={change} rows={10} aria-describedby="text-hint" className={inputClass} />
            </label>
            <p id="text-hint" className={hintClass}>
              {content.html.trim()
                ? "Com HTML próprio, este texto é a versão para quem lê sem formatação."
                : "Uma linha em branco separa parágrafos. Endereços com https:// viram links."}
            </p>
          </div>
          <details open={Boolean(initial.html)} className={`${cardClass} p-4`}>
            <summary className="cursor-pointer text-sm font-medium">Usar HTML próprio</summary>
            <label className={`${labelClass} mt-3`}>
              HTML
              <textarea name="html" value={content.html} onChange={change} rows={10} spellCheck={false} className={`${inputClass} font-mono`} />
            </label>
          </details>
          <p className={hintClass}>
            Para personalizar, use:{" "}
            {MERGE_TAGS.map((tag) => (
              <code key={tag} className="mr-2">
                {tag}
              </code>
            ))}
          </p>
          <p className={`${hintClass} flex items-center gap-1.5`}>
            <Icon name="check" />
            Se faltar o link de descadastro, ele entra sozinho no fim do e-mail.
          </p>
        </div>
        <EmailPreview content={content} senderName={senderName} />
      </div>
    </form>
  );
}
