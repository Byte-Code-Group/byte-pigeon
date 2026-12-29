"use client";

import { Children, createContext, useContext, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";

type Ordem = { coluna: number; desc: boolean } | null;
const Contexto = createContext<{ ordem: Ordem; ordenar: (coluna: number) => void }>({ ordem: null, ordenar: () => {} });

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Texto da célula vira data ou número quando for um; vazio e "—" viram null (sempre no fim). */
function valorDaCelula(texto: string): number | string | null {
  const t = texto.replace(/\s+/g, " ").trim();
  if (/^[-–—]?$/.test(t)) return null;
  const d = /^(\d{1,2})(?:\/(\d{1,2})| (?:de )?([a-zç]{3})[a-zç]*\.?)(?:(?:\/| (?:de )?)(\d{4}|\d{2})(?!:|\d))?(?:\D+(\d{2}):(\d{2}))?/i.exec(t);
  const mes = d ? (d[2] ? Number(d[2]) - 1 : MESES.indexOf(d[3].toLowerCase())) : -1;
  if (d && mes >= 0 && mes < 12) {
    const ano = d[4] ? Number(d[4]) + (d[4].length === 2 ? 2000 : 0) : new Date().getFullYear();
    return Date.UTC(ano, mes, Number(d[1]), Number(d[5] ?? 0), Number(d[6] ?? 0));
  }
  const n = t.replace(/R\$|%|\s/g, "").replace("−", "-");
  if (/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(n)) return Number(n.replace(/\./g, "").replace(",", "."));
  if (/^-?\d+\.\d+$/.test(n)) return Number(n);
  return t;
}

function comparar(a: number | string | null, b: number | string | null, desc: boolean): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  const r = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "pt-BR", { numeric: true, sensitivity: "base" });
  return desc ? -r : r;
}

function lerCelula(linha: HTMLTableRowElement, coluna: number) {
  const td = linha.cells[coluna];
  const data = td?.querySelector("time[datetime]")?.getAttribute("datetime");
  if (data && !Number.isNaN(Date.parse(data))) return Date.parse(data);
  const select = td?.querySelector("select");
  return valorDaCelula(select?.selectedOptions[0]?.text ?? td?.textContent ?? "");
}

/** Tabela com cabeçalhos que ordenam. Use com ThOrdenavel e CorpoOrdenavel, só quando a lista inteira está na tela. */
export function TabelaOrdenavel(props: ComponentPropsWithoutRef<"table">) {
  const [ordem, setOrdem] = useState<Ordem>(null);
  const ordenar = (coluna: number) => setOrdem((o) => ({ coluna, desc: o?.coluna === coluna && !o.desc }));
  return (
    <Contexto.Provider value={{ ordem, ordenar }}>
      <table {...props} />
    </Contexto.Provider>
  );
}

export function ThOrdenavel({ children, ...props }: ComponentPropsWithoutRef<"th">) {
  const { ordem, ordenar } = useContext(Contexto);
  const th = useRef<HTMLTableCellElement>(null);
  const [coluna, setColuna] = useState(-1);
  useLayoutEffect(() => setColuna(th.current?.cellIndex ?? -1), []);
  const rotulo = Children.toArray(children);
  // Coluna de ações (vazia ou só para leitor de tela) não ordena.
  if (!rotulo.length || !rotulo.every((c) => typeof c === "string" || typeof c === "number")) return <th {...props}>{children}</th>;
  const ativa = ordem?.coluna === coluna;
  return (
    <th {...props} ref={th} aria-sort={ativa ? (ordem?.desc ? "descending" : "ascending") : "none"}>
      <BotaoOrdenar ativa={ativa} desc={!!ordem?.desc} onClick={() => ordenar(coluna)}>{children}</BotaoOrdenar>
    </th>
  );
}

function BotaoOrdenar({ ativa, desc, onClick, children }: { ativa: boolean; desc: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} style={{ font: "inherit", color: "inherit", letterSpacing: "inherit", textTransform: "inherit", textAlign: "inherit", background: "none", border: 0, padding: 0, cursor: "pointer" }}>
      {children}
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        style={{ display: "inline-block", verticalAlign: "-1px", marginLeft: 4, opacity: ativa ? 1 : 0.35 }}>
        <path d={!ativa ? "m7 9 5-5 5 5M7 15l5 5 5-5" : desc ? "m6 9 6 6 6-6" : "m6 15 6-6 6 6"} />
      </svg>
    </button>
  );
}

export function CorpoOrdenavel({ children, ...props }: ComponentPropsWithoutRef<"tbody">) {
  const { ordem } = useContext(Contexto);
  const corpo = useRef<HTMLTableSectionElement>(null);
  const originais = Children.toArray(children);
  const [posicoes, setPosicoes] = useState<number[]>([]);
  const valida = !!ordem && posicoes.length === originais.length;
  const atuais = valida ? posicoes : originais.map((_, i) => i);

  // Lê o que está na tela e reordena os filhos pelo React; roda a cada render para acompanhar dados novos.
  useLayoutEffect(() => {
    const linhas = Array.from(corpo.current?.rows ?? []);
    if (!ordem || linhas.length !== atuais.length) return; // linha que não é 1 para 1 (detalhe aberto): não mexe
    const nova = linhas
      .map((l, i) => ({ i: atuais[i], v: lerCelula(l, ordem.coluna) }))
      .sort((a, b) => comparar(a.v, b.v, ordem.desc) || a.i - b.i)
      .map((x) => x.i);
    if (nova.some((n, i) => n !== atuais[i])) setPosicoes(nova);
  });

  return <tbody {...props} ref={corpo}>{atuais.map((i) => originais[i])}</tbody>;
}
