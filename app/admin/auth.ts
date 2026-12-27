// Só roda no servidor. Toda nova função de administrador deve chamar sessaoValida().
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "atmos_admin";
const DURACAO = 2 * 60 * 60; // 2 horas

function config() {
  const hash = process.env.ADMIN_PASSWORD_HASH ?? "";
  const segredo = process.env.SESSION_SECRET ?? "";
  // sem configuração, ninguém entra
  return hash.includes(":") && segredo.length >= 32 ? { hash, segredo } : null;
}
const iguais = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
// trocar a senha também derruba as sessões abertas
const assinar = (texto: string, c: { hash: string; segredo: string }) =>
  createHmac("sha256", c.segredo + c.hash).update(texto).digest();

export function senhaCorreta(senha: string) {
  const c = config();
  if (!c || senha.length > 200) return false;
  const [sal, esperado] = c.hash.split(":");
  return iguais(scryptSync(senha, sal, 64), Buffer.from(esperado, "hex"));
}

export async function criarSessao() {
  const c = config()!;
  const validade = String(Math.floor(Date.now() / 1000) + DURACAO);
  (await cookies()).set(COOKIE, `${validade}.${assinar(validade, c).toString("hex")}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: DURACAO,
  });
}

export async function sessaoValida() {
  const c = config();
  const [validade, assinatura] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!c || !validade || !assinatura) return false;
  return iguais(Buffer.from(assinatura, "hex"), assinar(validade, c)) && Number(validade) > Date.now() / 1000;
}
