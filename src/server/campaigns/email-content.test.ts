import { describe, expect, it } from "vitest";
import { composeHtml, composeText, findContentIssues } from "./email-content";

const compose = (body: Partial<Parameters<typeof composeHtml>[0]>) =>
  composeHtml({ html: "", text: "", preheader: "", ...body }, "Loja <1>");

describe("composeHtml", () => {
  it("builds escaped paragraphs and links from plain text", () => {
    const html = compose({ text: "Oi {{firstName}} & cia\n\nVeja https://x.com/a?b=1&c=2." });
    expect(html).toContain("Oi {{firstName}} &amp; cia</p>");
    expect(html).toContain('<a href="https://x.com/a?b=1&amp;c=2" style="color:#3a4a7c">https://x.com/a?b=1&amp;c=2</a>.</p>');
  });

  it("does not swallow quotes around a URL", () => {
    expect(compose({ text: 'em "https://x.com"' })).toContain('<a href="https://x.com" ');
  });

  it("adds the unsubscribe link inside the body when missing", () => {
    expect(compose({ html: "<body><p>Oi</p></body>" })).toMatch(/Loja &lt;1&gt; · <a href="\{\{unsubscribeUrl\}\}".*<\/p><\/body>$/);
  });

  it("keeps the author's unsubscribe link", () => {
    const html = '<a href="{{ unsubscribeUrl }}">sair</a>';
    expect(compose({ html })).toBe(html);
  });

  it("puts the hidden preheader first", () => {
    const html = compose({ html: '<body class="x"><p>Oi</p></body>', preheader: "Frete & mais" });
    expect(html).toMatch(/^<body class="x"><div style="display:none[^>]*>Frete &amp; mais<\/div><p>Oi/);
  });
});

it("composeText adds the unsubscribe URL once", () => {
  expect(composeText({ text: "Oi" })).toBe("Oi\n\nNão quero mais receber: {{unsubscribeUrl}}");
  expect(composeText({ text: "Oi {{unsubscribeUrl}}" })).toBe("Oi {{unsubscribeUrl}}");
});

describe("findContentIssues", () => {
  const issues = (html: string) => findContentIssues({ subject: "Oi", html, text: "" });

  it("blocks an empty subject and body", () => {
    expect(findContentIssues({ subject: " ", html: "", text: "" }).map((i) => [i.field, i.blocking])).toEqual([
      ["subject", true],
      ["content", true],
    ]);
  });

  it.each(['<a href="">Ver <b>tudo</b></a>', '<a href="#">Ver tudo</a>', "<a>Ver tudo</a>", "<a href='https://'>Ver tudo</a>"])(
    "says which link has no address: %s",
    (html) => expect(issues(html)).toEqual([{ field: "links", message: "1 link sem endereço, em “Ver tudo”", blocking: true }]),
  );

  it("accepts real links, merge tags, anchors and comments", () => {
    expect(
      issues('<a href="https://x.com">a</a><a href="{{unsubscribeUrl}}">b</a><a name="top"></a><a href=mailto:a@x.com>c</a><!-- <a href="">d</a> --><abbr>e</abbr>'),
    ).toEqual([]);
  });

  it("only advises about images without description", () => {
    expect(issues('<img src="a.png"><img src="b.png" alt="">')).toEqual([
      { field: "images", message: "1 imagem sem descrição", blocking: false },
    ]);
  });
});
