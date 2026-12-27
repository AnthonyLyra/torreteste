"use client";

import { useEffect } from "react";

type Janela = Window & { VLibras?: { Widget: new (url: string) => unknown } };
const marcacao = '<div vw class="enabled"><div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div></div>';

export default function VLibras({ ativo }: { ativo: boolean }) {
  useEffect(() => {
    if (!ativo || document.getElementById("vlibras-script")) return;
    const script = document.createElement("script");
    script.id = "vlibras-script";
    script.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    script.onload = () => {
      const w = window as Janela;
      if (!w.VLibras) return;
      new w.VLibras.Widget("https://vlibras.gov.br/app");
      // o widget espera o evento de carregamento da página, que já aconteceu
      if (document.readyState === "complete") window.onload?.(new Event("load"));
    };
    document.body.appendChild(script);
  }, [ativo]);

  return <div style={{ display: ativo ? "block" : "none" }} dangerouslySetInnerHTML={{ __html: marcacao }} />;
}
