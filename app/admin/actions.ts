"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, criarSessao, senhaCorreta } from "./auth";

// Limite em memória: 5 tentativas a cada 15 minutos por IP.
const tentativas = new Map<string, { n: number; ate: number }>();

export async function entrar(_anterior: string, dados: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const agora = Date.now();
  const atual = tentativas.get(ip);
  const registro = atual && atual.ate > agora ? atual : { n: 0, ate: agora + 15 * 60 * 1000 };
  if (registro.n >= 5) return "Muitas tentativas. Aguarde 15 minutos.";
  registro.n++;
  tentativas.set(ip, registro);

  const senha = dados.get("senha");
  if (typeof senha !== "string" || !senhaCorreta(senha)) return "Senha incorreta.";
  tentativas.delete(ip);
  await criarSessao();
  redirect("/admin");
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect("/admin");
}
