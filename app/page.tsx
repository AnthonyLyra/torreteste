"use client";

import { useState } from "react";
import { Outfit } from "next/font/google";
import MapaCampus from "./MapaCampus";

const fonte = Outfit({ subsets: ["latin"] });

// DADOS DE EXEMPLO. Limites de alerta ilustrativos: a Defesa Civil define os reais.
type Id = "chuva" | "temp" | "umidade" | "vento" | "radiacao";
const onda = (i: number, p: number) => Math.sin(i / p);
const sensores: Record<Id, { nome: string; un: string; serie: (i: number, s: number) => number }> = {
  chuva: { nome: "Pluviômetro", un: "mm", serie: (i, s) => [0.6, 2.4, 5.5][s] * (0.5 + 0.5 * Math.abs(Math.sin(i * 0.7))) },
  temp: { nome: "Temperatura", un: "°C", serie: (i, s) => [29, 26, 23][s] + 3 * onda(i, 4) },
  umidade: { nome: "Umidade", un: "%", serie: (i, s) => [62, 78, 92][s] - 6 * onda(i, 4) },
  vento: { nome: "Anemômetro e direção", un: "m/s", serie: (i, s) => [2.5, 5, 9][s] + 1.2 * onda(i, 3) },
  radiacao: { nome: "Radiação solar", un: "W/m²", serie: (i, s) => [850, 420, 140][s] * Math.max(0, Math.sin(((i - 65) * Math.PI) / 12)) },
};
const menu: [string, string[]][] = [
  ["", ["Visão geral", "Mapa meteorológico", "Estações meteorológicas", "Monitoramento ao vivo"]],
  ["Dados e inteligência", ["Banco de dados", "Histórico climático", "Análises avançadas", "Comparação de períodos", "Alertas meteorológicos"]],
  ["Pesquisa e desenvolvimento", ["Laboratório de pesquisa", "Projetos científicos", "Exportação de dados", "API e integrações"]],
  ["Plataforma", ["Documentação", "Sobre o projeto", "Configurações"]],
];
// Localização aproximada do IFAL Penedo. Confirme o ponto exato da estação.
const LAT = -10.286268, LON = -36.544041;
const ids = Object.keys(sensores) as Id[];
const cenarios = ["Dia calmo", "Chuva persistente", "Chuva intensa"];
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
const vidro = "rounded-3xl border border-white/80 bg-white/75 shadow-lg shadow-indigo-200/40 backdrop-blur";
const anima = "transition-all duration-300 hover:-translate-y-0.5 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-indigo-500";
const tons: Record<Id, [string, string]> = {
  chuva: ["#38bdf8", "#6366f1"], temp: ["#fbbf24", "#fb7185"], umidade: ["#2dd4bf", "#38bdf8"],
  vento: ["#a78bfa", "#60a5fa"], radiacao: ["#fde047", "#fb923c"],
};
const degrade = (id: Id) => `linear-gradient(135deg, ${tons[id][0]}, ${tons[id][1]})`;

export default function Home() {
  const [pagina, setPagina] = useState("Visão geral");
  const [aberto, setAberto] = useState(false);
  const [regiao, setRegiao] = useState(true);
  const [tresD, setTresD] = useState(true);
  const [s, setS] = useState(0);
  const [ativo, setAtivo] = useState<Id>("chuva");
  const [periodo, setPeriodo] = useState(24);
  const [barra, setBarra] = useState<number | null>(null);

  const serie = (id: Id) => Array.from({ length: 72 }, (_, i) => sensores[id].serie(i, s));
  const atual = (id: Id) => serie(id)[71];
  const chuva24 = soma(serie("chuva").slice(-24));
  const status = chuva24 >= 70 ? ["Alerta", "#ff6b4a"] : chuva24 >= 30 ? ["Atenção", "#ffb020"] : ["Normal", "#f3ee1a"];
  const dados = serie(ativo).slice(-periodo);
  const maior = Math.max(...serie(ativo), 1);
  const direcao = [95, 130, 160][s];
  const rumo = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"][Math.round(direcao / 45) % 8];
  const escolher = (id: Id) => { setAtivo(id); setBarra(null); };
  const pilula = (on: boolean) =>
    `${anima} rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-gradient-to-r from-sky-400 to-indigo-500 text-white shadow-lg shadow-indigo-300/50" : "bg-white text-slate-600 shadow-sm hover:shadow-md"}`;

  const painel = pagina === "Visão geral" || pagina === "Monitoramento ao vivo";
  const comMapa = painel || pagina === "Mapa meteorológico" || pagina === "Estações meteorológicas";
  const bbox = regiao ? "-37.15,-10.65,-36.15,-9.85" : "-36.56,-10.30,-36.53,-10.27";
  const mapa = (
    <div className={`${vidro} overflow-hidden p-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-2">
        <h2>Estação IFAL Penedo</h2>
        <div className="flex gap-1">
          <button aria-pressed={tresD} className={pilula(tresD)} onClick={() => setTresD(true)}>Campus 3D</button>
          <button aria-pressed={!tresD && regiao} className={pilula(!tresD && regiao)} onClick={() => { setTresD(false); setRegiao(true); }}>Baixo São Francisco</button>
          <button aria-pressed={!tresD && !regiao} className={pilula(!tresD && !regiao)} onClick={() => { setTresD(false); setRegiao(false); }}>Estação</button>
        </div>
      </div>
      {tresD ? <MapaCampus leituras={ids.map((id): [string, string] => [sensores[id].nome, `${num(atual(id))} ${sensores[id].un}`])} /> : (
      <iframe key={bbox} title="Mapa com a localização da estação do IFAL Penedo" loading="lazy"
        className={`w-full rounded-2xl ${painel ? "h-96" : "h-[65vh]"}`}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${LAT},${LON}`} />
      )}
    </div>
  );

  const fundoStatus = status[0] === "Alerta" ? "from-rose-200 to-orange-100" : status[0] === "Atenção" ? "from-amber-200 to-yellow-50" : "from-emerald-200 to-sky-100";

  return (
    <main className={`${fonte.className} min-h-screen bg-gradient-to-br from-sky-50 via-indigo-50 to-rose-50 text-slate-700 lg:flex`}>
      <nav className="border-r border-white bg-white/70 p-4 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <strong className="bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-2xl text-transparent">torre-ifal</strong>
          <button className={`${pilula(aberto)} lg:hidden`} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>Menu</button>
        </div>
        <div className={`${aberto ? "block" : "hidden"} lg:block`}>
          {menu.map(([grupo, itens]) => (
            <div key={grupo} className="mt-5">
              {grupo && <h2 className="px-3 pb-1 text-xs text-slate-400">{grupo}</h2>}
              {itens.map((item) => (
                <button key={item} aria-current={item === pagina ? "page" : undefined}
                  onClick={() => { setPagina(item); setAberto(false); }}
                  className={`block w-full rounded-xl px-3 py-2 text-left text-sm transition-all duration-300 hover:translate-x-1 active:scale-95 motion-reduce:transform-none ${item === pagina ? "bg-gradient-to-r from-sky-400 to-indigo-500 text-white shadow-md shadow-indigo-300/50" : "hover:bg-indigo-50"}`}>
                  {item}
                </button>
              ))}
            </div>
          ))}
        </div>
      </nav>

      <div className="min-w-0 flex-1 space-y-5 p-4 sm:p-7">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold text-slate-800">{pagina}</h1>
            <p className="text-sm text-slate-500">Estação IFAL Penedo. Dados de exemplo, não use para decisões.</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Simulação">
            {cenarios.map((c, i) => (
              <button key={c} aria-pressed={i === s} className={pilula(i === s)} onClick={() => setS(i)}>{c}</button>
            ))}
          </div>
        </header>

        {painel && (
          <>
            <section className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r ${fundoStatus} p-5 shadow-lg shadow-indigo-100 transition-all duration-500`} aria-live="polite">
              <div>
                <p className="text-sm">Situação pela chuva em 24 horas</p>
                <p className="text-4xl font-semibold text-slate-800">{status[0]}</p>
              </div>
              <p className="text-lg">Acumulado: {num(chuva24)} mm</p>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {ids.map((id) => {
                const v = serie(id).slice(-24);
                const min = Math.min(...v), faixa = Math.max(...v) - min || 1;
                return (
                  <button key={id} aria-pressed={id === ativo} onClick={() => escolher(id)}
                    className={`${vidro} ${anima} p-4 text-left hover:shadow-xl ${id === ativo ? "ring-2 ring-indigo-400" : ""}`}>
                    <span className="block h-1.5 w-10 rounded-full" style={{ background: degrade(id) }} />
                    <span className="mt-3 block text-sm text-slate-500">{id === "vento" ? "Vento" : sensores[id].nome}</span>
                    <span className="block text-3xl font-semibold text-slate-800">{num(atual(id))}<span className="ml-1 text-sm font-normal">{sensores[id].un}</span></span>
                    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-2 h-8 w-full" aria-hidden="true">
                      <polyline fill="none" stroke={tons[id][1]} strokeWidth="2" vectorEffect="non-scaling-stroke"
                        points={v.map((n, i) => `${(i / 23) * 100},${22 - ((n - min) / faixa) * 20}`).join(" ")} />
                    </svg>
                  </button>
                );
              })}
            </section>

            <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
              <div className={`${vidro} p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{sensores[ativo].nome}</h2>
                  <div className="flex gap-2">
                    {[1, 24, 72].map((h) => (
                      <button key={h} aria-pressed={h === periodo} className={pilula(h === periodo)} onClick={() => { setPeriodo(h); setBarra(null); }}>{h} h</button>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm" aria-live="polite">
                  {barra !== null ? `Há ${dados.length - 1 - barra} h: ${num(dados[barra])} ${sensores[ativo].un}`
                    : ativo === "chuva" ? `Acumulado no período: ${num(soma(dados))} mm` : "Toque em uma barra para ver o valor."}
                </p>
                <div className="mt-4 flex h-48 items-end gap-0.5">
                  {dados.map((v, i) => (
                    <button key={i} aria-label={`${num(v)} ${sensores[ativo].un}`} onClick={() => setBarra(i)} onMouseEnter={() => setBarra(i)} onFocus={() => setBarra(i)}
                      className={`max-w-10 flex-1 rounded-t-full transition-all duration-500 motion-reduce:transition-none ${barra === null || barra === i ? "opacity-100" : "opacity-50"}`}
                      style={{ height: `${Math.max(2, (v / maior) * 100)}%`, background: degrade(ativo) }} />
                  ))}
                </div>
              </div>

              <div className={`${vidro} p-5 text-center`}>
                <h2 className="text-left font-semibold">Direção do vento</h2>
                <svg viewBox="0 0 200 200" className="mx-auto w-52" role="img" aria-label={`Vento de ${rumo}, ${direcao} graus`}>
                  <circle cx="100" cy="100" r="80" fill="none" stroke="#c7d2fe" strokeWidth="10" strokeDasharray="2 8" />
                  <g className="transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `rotate(${direcao}deg)`, transformOrigin: "100px 100px" }}>
                    <circle cx="100" cy="20" r="9" fill="#6366f1" />
                  </g>
                  <text x="100" y="12" textAnchor="middle" fontSize="12">N</text>
                  <text x="100" y="108" textAnchor="middle" fontSize="38" fill="#1e293b">{rumo}</text>
                  <text x="100" y="132" textAnchor="middle" fontSize="13">{direcao}°</text>
                </svg>
              </div>
            </section>
          </>
        )}

        {comMapa && mapa}
        {pagina === "Estações meteorológicas" && (
          <p className={`${vidro} p-5`}>Sensores: pluviômetro, radiação solar, temperatura e umidade, anemômetro e direção do vento.</p>
        )}
        {!comMapa && <p className={`${vidro} p-8`}>Esta área ainda está em construção.</p>}

        <footer className="text-sm">
          Emergência: <a className="underline" href="tel:199">Defesa Civil 199</a> ou <a className="underline" href="tel:193">Bombeiros 193</a>
        </footer>
      </div>
    </main>
  );
}
