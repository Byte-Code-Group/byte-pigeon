import type { CampaignContent } from "./campaign";
import { escapeHtml } from "./template";

type Body = Pick<CampaignContent, "html" | "text" | "preheader">;

export const UNSUBSCRIBE_LABEL = "Não quero mais receber";
const HAS_UNSUBSCRIBE = /\{\{\s*unsubscribeUrl\s*\}\}/;

/** Blank lines split paragraphs; bare URLs become links. System fonts, since readers ignore web fonts. */
function textToHtml(text: string): string {
  const paragraphs = text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) =>
      escapeHtml(paragraph)
        .replace(/https?:\/\/(?:(?!&quot;|&lt;|&gt;|&#39;)[^\s])+/g, (match) => {
          const url = match.replace(/[.,;:!?)]+$/, "");
          return `<a href="${url}" style="color:#3a4a7c">${url}</a>${match.slice(url.length)}`;
        })
        .replaceAll("\n", "<br>"),
    )
    .map((paragraph) => `<p style="margin:0 0 16px">${paragraph}</p>`)
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:24px;background:#ffffff;color:#222222;font:16px/1.5 Arial,sans-serif"><div style="max-width:560px;margin:0 auto">${paragraphs}</div></body></html>`;
}

function insertBefore(html: string, closingTag: RegExp, addition: string): string {
  const index = html.search(closingTag);
  return index < 0 ? html + addition : html.slice(0, index) + addition + html.slice(index);
}

/** Final HTML template: always has an unsubscribe link, even when the author forgot it. */
export function composeHtml({ html, text, preheader }: Body, senderName: string): string {
  let result = html.trim() ? html : textToHtml(text);
  if (!HAS_UNSUBSCRIBE.test(result)) {
    result = insertBefore(
      result,
      /<\/body>/i,
      `<p style="max-width:560px;margin:24px auto 0;font:13px/1.4 Arial,sans-serif;color:#666666">${escapeHtml(senderName)} · <a href="{{unsubscribeUrl}}" style="color:#666666">${UNSUBSCRIBE_LABEL}</a></p>`,
    );
  }
  if (preheader.trim()) {
    const hidden = `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>`;
    const body = /<body[^>]*>/i.exec(result);
    const at = body ? body.index + body[0].length : 0;
    result = result.slice(0, at) + hidden + result.slice(at);
  }
  return result;
}

export function composeText({ text }: Pick<Body, "text">): string {
  return HAS_UNSUBSCRIBE.test(text) ? text : `${text}\n\n${UNSUBSCRIBE_LABEL}: {{unsubscribeUrl}}`.trim();
}

export interface ContentIssue {
  field: "subject" | "content" | "links" | "images";
  message: string;
  /** Blocking issues keep the campaign from being sent; the rest are advice. */
  blocking: boolean;
}

const attribute = (tag: string, name: string) => {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match ? (match[1] ?? match[2] ?? match[3] ?? "").trim() : null;
};

export function findContentIssues(content: Pick<CampaignContent, "subject" | "html" | "text">): ContentIssue[] {
  const issues: ContentIssue[] = [];
  if (!content.subject.trim()) {
    issues.push({ field: "subject", message: "Falta o assunto.", blocking: true });
  }
  if (!content.html.trim() && !content.text.trim()) {
    issues.push({ field: "content", message: "O e-mail está sem texto.", blocking: true });
  }

  // shortcut: regex scan, not an HTML parser; upgrade if campaigns get a visual editor.
  const html = content.html.replace(/<!--[\s\S]*?-->/g, "");
  const broken = [...html.matchAll(/(<a(?:\s[^>]*)?>)([\s\S]*?)<\/a>/gi)].filter(([, tag]) => {
    const href = attribute(tag, "href");
    // Anchors with only name/id are jump targets, not links.
    if (href === null) return attribute(tag, "name") === null && attribute(tag, "id") === null;
    return /^(#|https?:\/*)?$/i.test(href);
  });
  if (broken.length > 0) {
    const label = broken[0][2].replace(/<[^>]*>/g, "").trim();
    const where = label ? `, em “${label}”` : "";
    issues.push({
      field: "links",
      message: broken.length === 1 ? `1 link sem endereço${where}` : `${broken.length} links sem endereço`,
      blocking: true,
    });
  }

  const undescribed = [...html.matchAll(/<img\b[^>]*>/gi)].filter(([tag]) => attribute(tag, "alt") === null);
  if (undescribed.length > 0) {
    issues.push({
      field: "images",
      message: undescribed.length === 1 ? "1 imagem sem descrição" : `${undescribed.length} imagens sem descrição`,
      blocking: false,
    });
  }
  return issues;
}
