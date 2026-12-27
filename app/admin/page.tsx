import Link from "next/link";
import { sair } from "./actions";
import { sessaoValida } from "./auth";
import Formulario from "./Formulario";

export const metadata = { title: "Administração | ATMOS Lab", robots: { index: false } };

export default async function Admin() {
  const admin = await sessaoValida();
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-4 text-slate-700">
      <section className={`w-full rounded-3xl bg-[#f1f1f1] p-6 shadow-lg ${admin ? "max-w-3xl" : "max-w-sm"}`}>
        <h1 className="text-2xl font-semibold text-[#0A5517]">{admin ? "Banco de Dados (Logs)" : "Acesso do administrador"}</h1>
        {admin ? (
          <>
            <p className="mt-4">Nenhum registro ainda.</p>
            <form action={sair} className="mt-6"><button className="rounded-full bg-[#0A5517] px-4 py-2 text-white">Sair</button></form>
          </>
        ) : <Formulario />}
        <Link href="/" className="mt-4 block text-sm underline">Voltar ao site</Link>
      </section>
    </main>
  );
}
