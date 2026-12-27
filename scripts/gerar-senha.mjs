// node scripts/gerar-senha.mjs  -> cria o arquivo .env.local
import { randomBytes, scryptSync } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const senha = await rl.question("Senha do admin (mínimo 12 caracteres): ");
rl.close();
if (senha.length < 12 || senha.length > 200) {
  console.error("Use entre 12 e 200 caracteres.");
  process.exit(1);
}
const sal = randomBytes(16).toString("hex");
const hash = scryptSync(senha, sal, 64).toString("hex");
try {
  writeFileSync(".env.local", `ADMIN_PASSWORD_HASH=${sal}:${hash}\nSESSION_SECRET=${randomBytes(32).toString("hex")}\n`, { flag: "wx" });
  console.log("Arquivo .env.local criado.");
} catch (e) {
  console.error(e.code === "EEXIST" ? "Já existe um .env.local. Renomeie-o e rode de novo." : e.message);
  process.exit(1);
}
