"use client";

import { useActionState } from "react";
import { entrar } from "./actions";

export default function Formulario() {
  const [erro, acao, enviando] = useActionState(entrar, "");
  return (
    <form action={acao} className="mt-4 space-y-3">
      <label className="block text-sm">Senha
        <input name="senha" type="password" required maxLength={200} autoComplete="current-password"
          className="mt-1 w-full rounded-xl border border-[#d8d8d8] bg-white px-3 py-2 text-black" />
      </label>
      <p role="alert" className="text-sm text-red-700">{erro}</p>
      <button disabled={enviando} className="w-full rounded-full bg-gradient-to-r from-[#19882c] to-[#0A5517] px-4 py-2 text-white transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-60">
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
