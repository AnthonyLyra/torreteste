"use client";

import { useState } from "react";

export type Coluna = { id: string; nome: string; unidade: string; valores: number[] };
type Formato = "csv" | "json" | "xml" | "txt";

const tipos: Record<Formato, [string, string]> = {
  csv: ["CSV (Excel)", "text/csv"],
  json: ["JSON", "application/json"],
  xml: ["XML", "application/xml"],
  txt: ["TXT", "text/plain"],
};

export default function Exportacao({ colunas, t }: { colunas: Coluna[]; t: (x: string) => string }) {
  const [horas, setHoras] = useState(24);
  const [fora, setFora] = useState<string[]>([]);
  const escolhidas = colunas.filter((c) => !fora.includes(c.id));

  function baixar(formato: Formato) {
    const agora = new Date();
    agora.setMinutes(0, 0, 0);
    const total = colunas[0].valores.length;
    const linhas = Array.from({ length: horas }, (_, i) => ({
      data: new Date(agora.getTime() - (horas - 1 - i) * 3600000),
      valores: escolhidas.map((c) => Math.round(c.valores[total - horas + i] * 100) / 100),
    }));
    const titulos = ["Data e hora", ...escolhidas.map((c) => `${c.nome} (${c.unidade})`)];
    const local = (d: Date) => d.toLocaleString("pt-BR").replace(",", "");
    const br = (v: number) => String(v).replace(".", ",");

    let texto = "";
    if (formato === "csv") {
      const corpo = [titulos, ...linhas.map((l) => [local(l.data), ...l.valores.map(br)])];
      // o \uFEFF faz o Excel reconhecer os acentos
      texto = "\uFEFF" + corpo.map((l) => l.join(";")).join("\r\n");
    } else if (formato === "txt") {
      // colunas de largura fixa: datas à esquerda, números à direita
      const corpo = [titulos, ...linhas.map((l) => [local(l.data), ...l.valores.map((v) => v.toFixed(2).replace(".", ","))])];
      const larguras = titulos.map((_, c) => Math.max(...corpo.map((l) => l[c].length)));
      const formatar = (l: string[]) => l.map((v, c) => (c === 0 ? v.padEnd(larguras[c]) : v.padStart(larguras[c]))).join(" | ");
      const divisor = larguras.map((n) => "-".repeat(n)).join("-+-");
      texto = "\uFEFF" + [
        "ATMOS Lab - Estação IFAL Penedo",
        "DADOS DE EXEMPLO",
        `Período: ${horas} horas | Gerado em: ${local(new Date())}`,
        "",
        formatar(corpo[0]),
        divisor,
        ...corpo.slice(1).map(formatar),
      ].join("\r\n") + "\r\n";
    } else if (formato === "json") {
      texto = JSON.stringify({
        estacao: "IFAL Penedo",
        dadosDeExemplo: true,
        sensores: escolhidas.map(({ id, nome, unidade }) => ({ id, nome, unidade })),
        leituras: linhas.map((l) => ({ dataHora: l.data.toISOString(), ...Object.fromEntries(escolhidas.map((c, i) => [c.id, l.valores[i]])) })),
      }, null, 2);
    } else {
      const itens = linhas.map((l) =>
        `  <leitura dataHora="${l.data.toISOString()}">\n` +
        escolhidas.map((c, i) => `    <${c.id} unidade="${c.unidade}">${l.valores[i]}</${c.id}>\n`).join("") +
        "  </leitura>").join("\n");
      texto = `<?xml version="1.0" encoding="UTF-8"?>\n<estacao nome="IFAL Penedo" dadosDeExemplo="true">\n${itens}\n</estacao>\n`;
    }

    const url = URL.createObjectURL(new Blob([texto], { type: `${tipos[formato][1]};charset=utf-8` }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `atmos-exemplo-${horas}h.${formato}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const botao = "rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 motion-reduce:transform-none";
  const verde = "bg-gradient-to-r from-[#19882c] to-[#0A5517] text-white shadow-lg shadow-green-900/20";

  return (
    <section className="max-w-2xl space-y-5 rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-lg shadow-black/5">
      <div>
        <h2 className="mb-2 font-semibold">{t("Período")}</h2>
        <div className="flex gap-2">
          {[24, 48, 72].map((h) => (
            <button key={h} aria-pressed={h === horas} onClick={() => setHoras(h)}
              className={`${botao} ${h === horas ? verde : "bg-[#f1f1f1]"}`}>{h} h</button>
          ))}
        </div>
      </div>
      <fieldset>
        <legend className="mb-2 font-semibold">{t("Sensores")}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {colunas.map((c) => (
            <label key={c.id} className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-[#19882c]" checked={!fora.includes(c.id)}
                onChange={() => setFora(fora.includes(c.id) ? fora.filter((x) => x !== c.id) : [...fora, c.id])} />
              {t(c.nome)} ({c.unidade})
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <h2 className="mb-2 font-semibold">{t("Baixar arquivo")}</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(tipos) as Formato[]).map((f) => (
            <button key={f} disabled={!escolhidas.length} onClick={() => baixar(f)} className={`${botao} ${verde}`}>{tipos[f][0]}</button>
          ))}
        </div>
      </div>
      <p className="text-sm">{t("Os arquivos contêm dados de exemplo.")}</p>
    </section>
  );
}
