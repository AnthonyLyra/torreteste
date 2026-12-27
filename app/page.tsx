"use client";

import { useEffect, useState } from "react";
import { Outfit } from "next/font/google";
import MapaCampus from "./MapaCampus";
import VLibras from "./VLibras";
import Exportacao from "./Exportacao";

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
  ["", ["Visão geral", "Mapa meteorológico", "Monitoramento ao vivo"]],
  ["Dados e inteligência", ["Histórico climático", "Análises avançadas", "Comparação de períodos", "Alertas meteorológicos"]],
  ["Pesquisa e desenvolvimento", ["Projetos científicos", "Exportação de dados", "API e integrações"]],
  ["Plataforma", ["Documentação", "Sobre o projeto", "Configurações"]],
];
const equipe = [["Anthony Fernandes Lyra", "Desenvolvimento"]];
// Traduções: [inglês, espanhol]
const textos: Record<string, [string, string]> = {
  "Visão geral": ["Overview", "Visión general"], "Mapa meteorológico": ["Weather map", "Mapa meteorológico"],
  "Monitoramento ao vivo": ["Live monitoring", "Monitoreo en vivo"], "Dados e inteligência": ["Data and insights", "Datos e inteligencia"],
  "Banco de Dados (Logs)": ["Database (Logs)", "Base de datos (Logs)"], "Histórico climático": ["Climate history", "Historial climático"],
  "Análises avançadas": ["Advanced analytics", "Análisis avanzado"], "Comparação de períodos": ["Period comparison", "Comparación de períodos"],
  "Alertas meteorológicos": ["Weather alerts", "Alertas meteorológicas"], "Pesquisa e desenvolvimento": ["Research and development", "Investigación y desarrollo"],
  "Projetos científicos": ["Science projects", "Proyectos científicos"], "Exportação de dados": ["Data export", "Exportación de datos"],
  "API e integrações": ["API and integrations", "API e integraciones"], "Plataforma": ["Platform", "Plataforma"],
  "Documentação": ["Documentation", "Documentación"], "Sobre o projeto": ["About the project", "Sobre el proyecto"], "Configurações": ["Settings", "Configuración"],
  "Pluviômetro": ["Rain gauge", "Pluviómetro"], "Temperatura": ["Temperature", "Temperatura"], "Umidade": ["Humidity", "Humedad"],
  "Vento": ["Wind", "Viento"], "Anemômetro e direção": ["Wind speed", "Anemómetro"], "Radiação solar": ["Solar radiation", "Radiación solar"],
  "Direção do vento": ["Wind direction", "Dirección del viento"], "Normal": ["Normal", "Normal"], "Atenção": ["Watch", "Atención"], "Alerta": ["Warning", "Alerta"],
  "Situação pela chuva em 24 horas": ["Status from 24-hour rainfall", "Situación por lluvia en 24 horas"], "Acumulado": ["Total", "Acumulado"],
  "Toque em uma barra para ver o valor.": ["Tap a bar to see its value.", "Toca una barra para ver el valor."],
  "Estação IFAL Penedo. Dados de exemplo, não use para decisões.": ["IFAL Penedo station. Sample data, do not use for decisions.", "Estación IFAL Penedo. Datos de ejemplo, no usar para decidir."],
  "Nenhum alerta foi emitido.": ["No alerts have been issued.", "No se ha emitido ninguna alerta."],
  "Esta área ainda está em construção.": ["This area is still under construction.", "Esta área aún está en construcción."],
  "Acesso restrito a administradores.": ["Administrators only.", "Acceso solo para administradores."],
  "Nenhum registro ainda.": ["No records yet.", "Aún no hay registros."],
  "Aparência e unidades": ["Appearance and units", "Apariencia y unidades"], "Modo noturno": ["Dark mode", "Modo nocturno"], "Idioma": ["Language", "Idioma"],
  "Temperatura em": ["Temperature unit", "Unidad de temperatura"], "Velocidade do vento": ["Wind speed unit", "Unidad de velocidad del viento"],
  "Precipitação": ["Precipitation", "Precipitación"], "Acessibilidade": ["Accessibility", "Accesibilidad"], "Ativar VLibras": ["Enable VLibras", "Activar VLibras"],
  "Créditos e equipe desenvolvedora": ["Credits and development team", "Créditos y equipo de desarrollo"], "Desenvolvimento": ["Development", "Desarrollo"],
  "Período": ["Period", "Período"], "Sensores": ["Sensors", "Sensores"], "Baixar arquivo": ["Download file", "Descargar archivo"],
  "Os arquivos contêm dados de exemplo.": ["Files contain sample data.", "Los archivos contienen datos de ejemplo."],
  "Emergência": ["Emergency", "Emergencia"], "Desenvolvido por": ["Developed by", "Desarrollado por"],
};
const escuro = `
.escuro, .escuro [class~="bg-white"] { background-color: #121a14 !important; color: #e3ece4; }
.escuro nav, .escuro [class~="bg-[#f1f1f1]"] { background-color: #1c261e !important; color: #e3ece4; }
.escuro [class*="text-[#0A5517]"] { color: #86d695 !important; }
.escuro [class*="text-slate-"] { color: #c5d3c7 !important; }
.escuro [class*="border-[#e6e6e6]"] { border-color: #2c3a2f !important; }
.escuro .faixa, .escuro .faixa * { color: #0f2a14 !important; }
`;
// Localização aproximada do IFAL Penedo. Confirme o ponto exato da estação.
const LAT = -10.286268, LON = -36.544041;
const ids = Object.keys(sensores) as Id[];
const num = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
const vidro = "rounded-3xl border border-[#e6e6e6] bg-white shadow-lg shadow-black/5 backdrop-blur";
const anima = "transition-all duration-300 hover:-translate-y-0.5 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-[#19882c]";
const tons: Record<Id, [string, string]> = {
  chuva: ["#19882c", "#0A5517"], temp: ["#8bc34a", "#19882c"], umidade: ["#34b27b", "#0f7a55"],
  vento: ["#5fa86b", "#0A5517"], radiacao: ["#c0ca33", "#5b8c1f"],
};
const degrade = (id: Id) => `linear-gradient(135deg, ${tons[id][0]}, ${tons[id][1]})`;

export default function Home() {
  const [pagina, setPagina] = useState("Visão geral");
  const [aberto, setAberto] = useState(false);
  const [regiao, setRegiao] = useState(true);
  const [tresD, setTresD] = useState(true);
  const s = 0; // cenário fixo dos dados de exemplo
  const [pref, setPref] = useState({ noturno: false, idioma: "pt", temp: "C", vento: "km/h", libras: false });
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    try { setPref((atual) => ({ ...atual, ...JSON.parse(localStorage.getItem("atmos-pref") || "{}") })); } catch {}
    try {
      const volta = sessionStorage.getItem("atmos-pagina");
      if (volta) { setPagina(volta); sessionStorage.removeItem("atmos-pagina"); }
    } catch {}
    setPronto(true);
  }, []);
  useEffect(() => {
    if (pronto) try { localStorage.setItem("atmos-pref", JSON.stringify(pref)); } catch {}
  }, [pref, pronto]);
  // O widget não tem como ser descarregado: para desligar, salva a escolha e recarrega a página.
  const alternarLibras = (libras: boolean) => {
    const nova = { ...pref, libras };
    setPref(nova);
    if (libras) return;
    try {
      localStorage.setItem("atmos-pref", JSON.stringify(nova));
      sessionStorage.setItem("atmos-pagina", "Configurações");
    } catch {}
    window.location.reload();
  };
  const t = (x: string) => (pref.idioma === "pt" ? x : textos[x]?.[pref.idioma === "en" ? 0 : 1] ?? x);
  const val = (id: Id, v: number) => num(id === "temp" && pref.temp === "F" ? v * 1.8 + 32 : id === "vento" && pref.vento === "km/h" ? v * 3.6 : v);
  const un = (id: Id) => (id === "temp" ? `°${pref.temp}` : id === "vento" ? pref.vento : sensores[id].un);
  const [ativo, setAtivo] = useState<Id>("chuva");
  const [periodo, setPeriodo] = useState(24);
  const [barra, setBarra] = useState<number | null>(null);

  const serie = (id: Id) => Array.from({ length: 72 }, (_, i) => Math.round(sensores[id].serie(i, s) * 100) / 100);
  const atual = (id: Id) => serie(id)[71];
  const chuva24 = soma(serie("chuva").slice(-24));
  const status = chuva24 >= 70 ? ["Alerta", "#ff6b4a"] : chuva24 >= 30 ? ["Atenção", "#ffb020"] : ["Normal", "#f3ee1a"];
  const dados = serie(ativo).slice(-periodo);
  const maior = Math.max(...serie(ativo), 1);
  const direcao = [95, 130, 160][s];
  const rumo = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"][Math.round(direcao / 45) % 8];
  const escolher = (id: Id) => { setAtivo(id); setBarra(null); };
  const pilula = (on: boolean) =>
    `${anima} rounded-full px-4 py-2 text-sm font-medium ${on ? "bg-gradient-to-r from-[#19882c] to-[#0A5517] text-white shadow-lg shadow-green-900/20" : "bg-[#f1f1f1] text-slate-700 shadow-sm hover:shadow-md"}`;

  const painel = pagina === "Visão geral" || pagina === "Monitoramento ao vivo";
  const comMapa = painel || pagina === "Mapa meteorológico";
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
      {tresD ? <MapaCampus leituras={ids.map((id): [string, string] => [t(sensores[id].nome), `${val(id, atual(id))} ${un(id)}`])} /> : (
      <iframe key={bbox} title="Mapa com a localização da estação do IFAL Penedo" loading="lazy"
        className={`w-full rounded-2xl ${painel ? "h-96" : "h-[65vh]"}`}
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${LAT},${LON}`} />
      )}
    </div>
  );

  const fundoStatus = status[0] === "Alerta" ? "from-rose-200 to-orange-100" : status[0] === "Atenção" ? "from-amber-200 to-yellow-50" : "from-[#d8efdc] to-[#f1f1f1]";

  return (
    <main className={`${fonte.className} ${pref.noturno ? "escuro" : ""} min-h-screen bg-white text-slate-700 lg:flex`}>
      <nav className="border-r border-[#e6e6e6] bg-[#f1f1f1] p-4 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/ifal-logo.png" alt="Instituto Federal de Alagoas" className="h-16 w-auto rounded-xl bg-white p-1.5 shadow-sm" />
            <strong className="text-2xl leading-tight text-[#0A5517]">ATMOS Lab</strong>
          </div>
          <button className={`${pilula(aberto)} lg:hidden`} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>Menu</button>
        </div>
        <div className={`grid transition-all duration-300 motion-reduce:transition-none lg:visible lg:grid-rows-[1fr] ${aberto ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
          <div className={`overflow-hidden transition-transform duration-300 motion-reduce:transition-none lg:translate-y-0 ${aberto ? "translate-y-0" : "-translate-y-4"}`}>
            {menu.map(([grupo, itens]) => (
              <div key={grupo} className="mt-4">
                {grupo && <h2 className="px-3 pb-1 text-xs font-semibold text-slate-500">{t(grupo)}</h2>}
                {itens.map((item) => (
                  <button key={item} aria-current={item === pagina ? "page" : undefined}
                    onClick={() => { setPagina(item); setAberto(false); }}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm transition-colors ${item === pagina ? "bg-gradient-to-r from-[#19882c] to-[#0A5517] text-white" : "hover:bg-white"}`}>
                    {t(item)}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </nav>

      <div className="min-w-0 flex-1 space-y-5 p-4 sm:p-7">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold text-[#0A5517]">{t(pagina)}</h1>
            <p className="text-sm text-slate-500">{t("Estação IFAL Penedo. Dados de exemplo, não use para decisões.")}</p>
          </div>
        </header>

        {painel && (
          <>
            <section className={`faixa flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-r ${fundoStatus} p-5 shadow-lg shadow-black/5 transition-all duration-500`} aria-live="polite">
              <div>
                <p className="text-sm">{t("Situação pela chuva em 24 horas")}</p>
                <p className="text-4xl font-semibold text-[#0A5517]">{t(status[0])}</p>
              </div>
              <p className="text-lg">{t("Acumulado")}: {num(chuva24)} mm</p>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {ids.map((id) => {
                const v = serie(id).slice(-24);
                const min = Math.min(...v), faixa = Math.max(...v) - min || 1;
                return (
                  <button key={id} aria-pressed={id === ativo} onClick={() => escolher(id)}
                    className={`${vidro} ${anima} p-4 text-left hover:shadow-xl ${id === ativo ? "ring-2 ring-[#19882c]" : ""}`}>
                    <span className="block h-1.5 w-10 rounded-full" style={{ background: degrade(id) }} />
                    <span className="mt-3 block text-sm text-slate-500">{t(id === "vento" ? "Vento" : sensores[id].nome)}</span>
                    <span className="block text-3xl font-semibold text-[#0A5517]">{val(id, atual(id))}<span className="ml-1 text-sm font-normal">{un(id)}</span></span>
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
                  <h2 className="font-semibold">{t(sensores[ativo].nome)}</h2>
                  <div className="flex gap-2">
                    {[1, 24, 72].map((h) => (
                      <button key={h} aria-pressed={h === periodo} className={pilula(h === periodo)} onClick={() => { setPeriodo(h); setBarra(null); }}>{h} h</button>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm" aria-live="polite">
                  {barra !== null ? `-${dados.length - 1 - barra} h: ${val(ativo, dados[barra])} ${un(ativo)}`
                    : ativo === "chuva" ? `${t("Acumulado")}: ${num(soma(dados))} mm` : t("Toque em uma barra para ver o valor.")}
                </p>
                <div className="mt-4 flex h-48 items-end gap-0.5">
                  {dados.map((v, i) => (
                    <button key={i} aria-label={`${val(ativo, v)} ${un(ativo)}`} onClick={() => setBarra(i)} onMouseEnter={() => setBarra(i)} onFocus={() => setBarra(i)}
                      className={`max-w-10 flex-1 rounded-t-full transition-all duration-500 motion-reduce:transition-none ${barra === null || barra === i ? "opacity-100" : "opacity-50"}`}
                      style={{ height: `${Math.max(2, (v / maior) * 100)}%`, background: degrade(ativo) }} />
                  ))}
                </div>
              </div>

              <div className={`${vidro} p-5 text-center`}>
                <h2 className="text-left font-semibold">{t("Direção do vento")}</h2>
                <svg viewBox="0 0 200 200" className="mx-auto w-52" role="img" aria-label={`Vento de ${rumo}, ${direcao} graus`}>
                  <circle cx="100" cy="100" r="80" fill="none" stroke="#cfe6d3" strokeWidth="10" strokeDasharray="2 8" />
                  <g className="transition-transform duration-700 motion-reduce:transition-none" style={{ transform: `rotate(${direcao}deg)`, transformOrigin: "100px 100px" }}>
                    <circle cx="100" cy="20" r="9" fill="#19882c" />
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
        {pagina === "Alertas meteorológicos" && <p className={`${vidro} p-8`}>{t("Nenhum alerta foi emitido.")}</p>}
        {pagina === "Configurações" && (
          <div className="max-w-2xl space-y-4">
            <section className={`${vidro} space-y-4 p-5`}>
              <h2 className="font-semibold">{t("Aparência e unidades")}</h2>
              <label className="flex items-center justify-between gap-3">{t("Modo noturno")}
                <input type="checkbox" className="h-5 w-5 accent-[#19882c]" checked={pref.noturno} onChange={(e) => setPref({ ...pref, noturno: e.target.checked })} />
              </label>
              {([
                ["idioma", "Idioma", [["pt", "Português"], ["en", "English"], ["es", "Español"]]],
                ["temp", "Temperatura em", [["C", "°C"], ["F", "°F"]]],
                ["vento", "Velocidade do vento", [["km/h", "km/h"], ["m/s", "m/s"]]],
              ] as ["idioma" | "temp" | "vento", string, string[][]][]).map(([chave, rotulo, opcoes]) => (
                <label key={chave} className="flex items-center justify-between gap-3">{t(rotulo)}
                  <select className="rounded-xl bg-[#f1f1f1] px-3 py-2" value={pref[chave]} onChange={(e) => setPref({ ...pref, [chave]: e.target.value })}>
                    {opcoes.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                  </select>
                </label>
              ))}
              <p className="flex justify-between gap-3">{t("Precipitação")}<span>mm</span></p>
            </section>
            <section className={`${vidro} p-5`}>
              <h2 className="mb-3 font-semibold">{t("Acessibilidade")}</h2>
              <label className="flex items-center justify-between gap-3">{t("Ativar VLibras")}
                <input type="checkbox" className="h-5 w-5 accent-[#19882c]" checked={pref.libras} onChange={(e) => alternarLibras(e.target.checked)} />
              </label>
            </section>
            <section className={`${vidro} p-5`}>
              <h2 className="mb-3 font-semibold">{t("Créditos e equipe desenvolvedora")}</h2>
              {equipe.map(([nome, funcao]) => <p key={nome}>{nome}: {t(funcao)}</p>)}
              <p className="mt-2 text-sm">Mapa: © colaboradores do OpenStreetMap.</p>
            </section>
          </div>
        )}
        {pagina === "Exportação de dados" && (
          <Exportacao t={t} colunas={ids.map((id) => ({
            id,
            nome: id === "vento" ? "Vento" : sensores[id].nome,
            unidade: un(id),
            valores: serie(id).map((v) => (id === "temp" && pref.temp === "F" ? v * 1.8 + 32 : id === "vento" && pref.vento === "km/h" ? v * 3.6 : v)),
          }))} />
        )}
        {!comMapa && !["Alertas meteorológicos", "Configurações", "Exportação de dados"].includes(pagina) && (
          <p className={`${vidro} p-8`}>{t("Esta área ainda está em construção.")}</p>
        )}

        <footer className="text-sm">
          {t("Emergência")}: <a className="underline" href="tel:199">Defesa Civil 199</a> ou <a className="underline" href="tel:193">Bombeiros 193</a>
          <p className="mt-4 border-t border-[#e6e6e6] pt-4 text-center text-slate-500">{t("Desenvolvido por")} Anthony Fernandes Lyra · <a className="underline" href="/admin">Admin</a></p>
        </footer>
      </div>
      <style>{escuro}</style>
      <VLibras ativo={pref.libras} />
    </main>
  );
}
